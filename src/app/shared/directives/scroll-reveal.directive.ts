
import {
  AfterViewInit,
  Directive,
  ElementRef,
  Input,
  OnDestroy,
  PLATFORM_ID,
  Renderer2,
  inject,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

type RevealDirection = 'up' | 'left' | 'right' | 'zoom';

@Directive({
  selector: '[appScrollReveal]',
  standalone: true,
})
export class ScrollRevealDirective implements AfterViewInit, OnDestroy {
  @Input('appScrollReveal') direction: RevealDirection = 'up';
  @Input() revealDelay = 0;

  private element = inject(ElementRef<HTMLElement>);
  private renderer = inject(Renderer2);
  private platformId = inject(PLATFORM_ID);

  private observer?: IntersectionObserver;

  ngAfterViewInit(): void {
    if (!isPlatformBrowser(this.platformId)) return;

    const nativeElement = this.element.nativeElement;

    const transforms: Record<RevealDirection, string> = {
      up: 'translate3d(0, 45px, 0)',
      left: 'translate3d(-45px, 0, 0)',
      right: 'translate3d(45px, 0, 0)',
      zoom: 'scale(0.92)',
    };

    this.renderer.setStyle(nativeElement, 'opacity', '0');
    this.renderer.setStyle(
      nativeElement,
      'transform',
      transforms[this.direction] || transforms.up
    );
    this.renderer.setStyle(
      nativeElement,
      'transition',
      'opacity 700ms ease, transform 700ms cubic-bezier(0.2, 0.65, 0.3, 1)'
    );
    this.renderer.setStyle(
      nativeElement,
      'transition-delay',
      `${this.revealDelay}ms`
    );
    this.renderer.setStyle(nativeElement, 'will-change', 'opacity, transform');

    if (typeof IntersectionObserver === 'undefined') {
      this.showElement();
      return;
    }

    this.observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            this.showElement();
            this.observer?.unobserve(nativeElement);
          }
        });
      },
      {
        threshold: 0.12,
        rootMargin: '0px 0px -40px 0px',
      }
    );

    this.observer.observe(nativeElement);
  }

  private showElement(): void {
    const nativeElement = this.element.nativeElement;

    this.renderer.setStyle(nativeElement, 'opacity', '1');
    this.renderer.setStyle(nativeElement, 'transform', 'translate3d(0, 0, 0) scale(1)');
    this.renderer.removeStyle(nativeElement, 'will-change');
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
  }
}
