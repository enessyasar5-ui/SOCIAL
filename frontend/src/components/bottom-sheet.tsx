import { useEffect, useRef, useState, type ReactNode } from 'react';

export type SheetState = 'peek' | 'half' | 'full';

interface BottomSheetProps {
  children: ReactNode;
  initial?: SheetState;
  peekHeight?: number;
  /** Kontrollü kullanım: dışarıdan state ver + değişimi dinle. Verilmezse iç state kullanılır. */
  state?: SheetState;
  onStateChange?: (s: SheetState) => void;
}

const STATES: SheetState[] = ['full', 'half', 'peek']; // index aşağı doğru artar
const TOP_GAP = 56; // full'da tutamağın üstte kalan boşluğu

type DragMode = 'pending' | 'sheet' | 'scroll';

export function BottomSheet({ children, initial = 'peek', peekHeight = 160, state: controlledState, onStateChange }: BottomSheetProps) {
  const [internalState, setInternalState] = useState<SheetState>(controlledState ?? initial);
  const state = controlledState ?? internalState;
  const setState = (next: SheetState) => {
    if (controlledState === undefined) setInternalState(next);
    onStateChange?.(next);
  };

  // Sheet, kapsayıcı (PHONE: `top-0 bottom-[52px]`, overflow-hidden) içinde yaşıyor.
  // Konumları pencereye değil GERÇEK kapsayıcı yüksekliğine göre hesapla, yoksa panel
  // yanlış oturup ortada takılır. Kapsayıcıyı ResizeObserver ile ölç.
  const rootRef = useRef<HTMLDivElement>(null);
  const [containerH, setContainerH] = useState(0);
  useEffect(() => {
    const el = rootRef.current?.parentElement;
    if (!el) return;
    const update = () => setContainerH(el.clientHeight);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const H = containerH || (typeof window !== 'undefined' ? window.innerHeight - 52 : 760);

  const anchors: Record<SheetState, number> = {
    full: TOP_GAP,
    half: H * 0.5,
    peek: Math.max(TOP_GAP, H - peekHeight),
  };

  const contentRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ y: number; base: number; mode: DragMode; fromHandle: boolean; pointerId: number } | null>(null);
  const [dragTranslate, setDragTranslate] = useState<number | null>(null);

  const dragging = dragTranslate !== null;
  const translate = dragTranslate ?? anchors[state];

  function beginSheetDrag(el: HTMLElement, pointerId: number, clientY: number) {
    if (!drag.current) return;
    drag.current.mode = 'sheet';
    drag.current.y = clientY; // buradan ölç → sıçrama olmasın
    drag.current.base = anchors[state];
    setDragTranslate(anchors[state]);
    try { el.setPointerCapture(pointerId); } catch { /* yoksay */ }
  }

  function onPointerDown(e: React.PointerEvent) {
    if (e.button != null && e.button !== 0) return;
    const fromHandle = !!(e.target as HTMLElement).closest('[data-sheet-handle]');
    console.log('[SHEET] down state=', state, 'target=', (e.target as HTMLElement).tagName, (e.target as HTMLElement).className?.toString().slice(0, 40), 'fromHandle=', fromHandle);
    drag.current = { y: e.clientY, base: anchors[state], mode: fromHandle ? 'sheet' : 'pending', fromHandle, pointerId: e.pointerId };
    if (fromHandle) {
      setDragTranslate(anchors[state]);
      try { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } catch { /* yoksay */ }
    }
  }

  function onPointerMove(e: React.PointerEvent) {
    const d = drag.current;
    if (!d) return;
    const dy = e.clientY - d.y;

    if (d.mode === 'pending') {
      if (Math.abs(dy) < 6) return; // küçük titreme: henüz karar verme
      const atTop = (contentRef.current?.scrollTop ?? 0) <= 0;
      // Aşağı + içerik en üstte → paneli indir. Yukarı + panel tam açık değil → paneli aç.
      // Diğer hallerde içerik kendi kaysın.
      if ((dy > 0 && atTop) || (dy < 0 && state !== 'full')) {
        beginSheetDrag(e.currentTarget as HTMLElement, e.pointerId, e.clientY);
      } else {
        d.mode = 'scroll';
        return;
      }
    }

    if (d.mode !== 'sheet') return;

    let t = d.base + (e.clientY - d.y);
    if (t < anchors.full) t = anchors.full + (t - anchors.full) / 4; // lastikli direnç
    if (t > anchors.peek) t = anchors.peek + (t - anchors.peek) / 4;
    setDragTranslate(t);
  }

  function endDrag() {
    const d = drag.current;
    drag.current = null;
    if (!d) return;

    if (d.mode !== 'sheet') {
      setDragTranslate(null);
      return;
    }

    const t = dragTranslate ?? d.base;
    const delta = t - d.base; // + aşağı, - yukarı

    // Tutamağa DOKUNMA (sürükleme yok) → aç/kapa. (İçeriğe dokunma sheet'i oynatmaz.)
    if (Math.abs(delta) < 8) {
      if (d.fromHandle) setState(state === 'peek' ? 'half' : 'peek');
      setDragTranslate(null);
      return;
    }

    const startIdx = STATES.indexOf(state);
    let nearestIdx = startIdx;
    let bestDist = Infinity;
    STATES.forEach((s, i) => {
      const dist = Math.abs(anchors[s] - t);
      if (dist < bestDist) { bestDist = dist; nearestIdx = i; }
    });

    // Yöne göre EN AZ bir kademe hareket garanti; çok çekildiyse atlamalı en yakına.
    const targetIdx = Math.min(
      STATES.length - 1,
      Math.max(0, delta > 0 ? Math.max(nearestIdx, startIdx + 1) : Math.min(nearestIdx, startIdx - 1)),
    );

    setState(STATES[targetIdx]);
    setDragTranslate(null);
  }

  return (
    <div
      ref={rootRef}
      className="absolute bottom-0 left-0 right-0 flex flex-col rounded-t-[24px] bg-[var(--kart)] shadow-[0_-8px_32px_rgba(0,0,0,0.18)]"
      style={{
        height: `${H}px`,
        transform: `translateY(${translate}px)`,
        transition: dragging ? 'none' : 'transform 0.32s cubic-bezier(0.32,0.72,0,1)',
        zIndex: 30,
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
    >
      <div
        data-sheet-handle
        className="flex shrink-0 touch-none select-none items-center justify-center pb-2 pt-3"
      >
        <span className="h-1.5 w-12 rounded-full bg-[var(--kenar)]" />
      </div>
      <div
        ref={contentRef}
        className="flex-1 overflow-y-auto px-4 pb-4"
        style={{
          overscrollBehavior: 'contain',
          // peek/half'ta panel her yerinden sürüklenir (içerik kaymaz); full'da içerik kayar.
          touchAction: state === 'full' ? 'pan-y' : 'none',
        }}
      >
        {children}
      </div>
    </div>
  );
}
