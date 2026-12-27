import { Component, DestroyRef, HostListener, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { interval } from 'rxjs';
import { ViewCmd } from '../../service/view-cmd';
import { ItemCmd, RepItem } from '../../service/item-cmd';
import { SideCmd } from '../../service/side-cmd';

type AnswerMode = 'typing' | 'choice' | 'img';

@Component({
  imports: [FormsModule],
  selector: 'app-repetition',
  styleUrl: './repetition.css',
  templateUrl: './repetition.html',
})
export class Repetition implements OnInit {
    private viewCmd = inject(ViewCmd)
    private itemCmd = inject(ItemCmd)
    private destroyRef = inject(DestroyRef)
    private route = inject(ActivatedRoute)
    private sideList = inject(SideCmd)

    title = signal("Placeholder")
    chars: string[] = ['S','S','R','A']
    charArr = signal<string[]>([])
    baseOpacity = signal(0.2)
    currDiviceer = signal(5)

    categoryId: number | null = null
    loading = signal(false)
    currentItem = signal<RepItem | null>(null)
    modeOptions = signal<AnswerMode[]>(['typing', 'choice'])
    mode = signal<AnswerMode>('typing')
    preferredMode: 'typing' | 'choice' = 'typing'
    typedAnswer = ""
    answered = signal(false)
    isCorrect = signal(false)
    revealed = signal(false)
    choices = signal<string[]>([])

    ngOnInit(): void {
        this.route.paramMap
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(params => {
                const id = parseInt(params.get('id') ?? '1', 10)
                this.categoryId = id
                this.loadBackground(id)
                this.loadRandomItem(id)
            })
    }

    constructor() {
        interval(500)
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(() => {
                this.baseOpacity.set(1 - Math.random())
                this.currDiviceer.set(Math.floor(Math.random() * 5 + 3))
            })
    }

    private async loadBackground(id: number): Promise<void> {
        try {
            const returnArr = await this.viewCmd.getView(id)
            this.title.set(returnArr[1])
            const parsed = JSON.parse(returnArr[2])
            this.chars = Array.isArray(parsed) ? parsed : []
        } catch (err) {
            console.error(err)
            this.chars = []
        }

        if (!this.chars.length) {
            this.charArr.set([])
            return
        }

        const tempArr: string[] = []
        while (tempArr.length < 1000) {
            tempArr.push(this.chars[Math.floor(Math.random() * this.chars.length)])
        }
        this.charArr.set(tempArr)
    }

    opacityVal(index: number) {
        return this.baseOpacity() + (index % this.currDiviceer()) * 0.1
    }

    private async loadRandomItem(id: number): Promise<void> {
        this.loading.set(true)
        this.resetRound()
        try {
            const item = await this.itemCmd.getRandomItem(id)
            this.currentItem.set(item)
            if (!item) return

            const types = ItemCmd.parseTypes(item.type)
            if (types.includes('img')) {
                this.modeOptions.set(['img'])
                this.mode.set('img')
                return
            }

            const answerModes = types.filter(
                (t): t is AnswerMode => t === 'typing' || t === 'choice'
            )
            const options: AnswerMode[] = answerModes.length
                ? answerModes
                : ['typing', 'choice']
            this.modeOptions.set(options)
            const nextMode = options.includes(this.preferredMode)
                ? this.preferredMode
                : options[0]
            this.mode.set(nextMode)
            if (nextMode === 'choice') {
                this.buildChoices(item)
            }
        } catch (err) {
            console.error(err)
            this.currentItem.set(null)
        } finally {
            this.loading.set(false)
        }
    }

    private resetRound() {
        this.typedAnswer = ""
        this.answered.set(false)
        this.isCorrect.set(false)
        this.revealed.set(false)
        this.choices.set([])
    }

    private buildChoices(item: RepItem | null) {
        const answer = (item?.answer ?? "").trim()
        const falseAnswers = ItemCmd.parseList(item?.fanswers ?? null)
            .map(a => a.trim())
            .filter(a => a.length > 0 && a !== answer)
        const all = answer ? [answer, ...falseAnswers] : falseAnswers
        this.choices.set(this.shuffle(all))
    }

    private shuffle(values: string[]): string[] {
        const arr = [...values]
        for (let i = arr.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1))
            ;[arr[i], arr[j]] = [arr[j], arr[i]]
        }
        return arr
    }

    setMode(mode: AnswerMode) {
        if (this.mode() === 'img') return
        if (!this.modeOptions().includes(mode)) return
        if (this.mode() === mode) return
        this.mode.set(mode)
        if (mode === 'typing' || mode === 'choice') {
            this.preferredMode = mode
        }
        this.answered.set(false)
        this.isCorrect.set(false)
        this.revealed.set(false)
        this.typedAnswer = ""
        this.choices.set([])
        if (mode === 'choice') {
            this.buildChoices(this.currentItem())
        }
    }

    checkTyping() {
        if (this.answered()) return
        const item = this.currentItem()
        if (!item) return
        const expected = (item.answer ?? "").trim().toLowerCase()
        const given = this.typedAnswer.trim().toLowerCase()
        this.isCorrect.set(
            given.length > 0 &&
                expected.length > 0 &&
                expected.includes(given)
        )
        this.answered.set(true)
    }

    choose(choice: string) {
        if (this.answered()) return
        this.isCorrect.set(this.isCorrectChoice(choice))
        this.answered.set(true)
    }

    isCorrectChoice(choice: string) {
        return choice === (this.currentItem()?.answer ?? "").trim()
    }

    reveal() {
        this.revealed.set(true)
    }

    @HostListener('document:keydown', ['$event'])
    onDocumentKeydown(event: KeyboardEvent) {
        if (event.key !== 'Enter' || event.defaultPrevented) return
        if (!this.canNext()) return
        event.preventDefault()
        this.nextItem()
    }

    private canNext() {
        return (
            this.currentItem() !== null &&
            !this.loading() &&
            (this.answered() || (this.mode() === 'img' && this.revealed()))
        )
    }

    nextItem() {
        if (this.categoryId === null || this.loading()) return
        const item = this.currentItem()
        if (item) {
            this.sideList.addElement({
                item,
                answer: item.answer ?? "",
                correct: this.mode() === 'img' ? null : this.isCorrect(),
            })
        }
        this.loadRandomItem(this.categoryId)
    }

    imageSrc(raw: string | null | undefined): string {
        if (!raw) return ""
        if (raw.startsWith("data:")) return raw
        return `data:image/png;base64,${raw}`
    }
}
