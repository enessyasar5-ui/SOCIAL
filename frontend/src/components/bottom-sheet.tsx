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
const TOP_GAP = 56;        // full'da tutamağın üstte kalan boşluğu
const DRAG_THRESHOLD = 6;  // bu kadar px hareketten önce sürükleme başlatma (tap'ler butona geçsin)

// Sürükleme kararı: henüz belli değil (tap olabilir) / paneli oynat
type DragMode = 'pending' | 'sheet';

export function BottomSheet({ children, initial = 'peek', state: controlledState, onStateChange }: BottomSheetProps) {
  const [internalState, setInternalState] = useState<SheetState>(controlledState ?? initial);
  const state = controlledState ?? internalState;

  const setState = (next: SheetState) => {
    if (controlledState === undefined) setInternalState(next);
    onStateChange?.(next);
  };

  // Kapsayıcı yüksekliğini ölç (PHONE container `top-0 bottom-[52px]` olabilir).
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

  // Tutamağın gerçek yüksekliğini ölç → peek'te tam olarak onu göster.
  const handleRef = useRef<HTMLDivElement>(null);
  const [handleH, setHandleH] = useState(56);
  useEffect(() => {
    const el = handleRef.current;
    if (!el) return;
    const update = () => setHandleH(el.offsetHeight || 56);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // ─── Duraklar (translateY px, 0 = en üst) ───
  // peek = panel TAMAMEN aşağı iner; sadece tutamaç şeridi görünür kalır.
  // Sıralama her viewport'ta garanti: full (56) < half (0.5H) < peek (H - tutamaç).
  const anchors: Record<SheetState, number> = {
    full: TOP_GAP,
    half: Math.round(H * 0.5),
    peek: H - handleH,
  };

  const contentRef = useRef<HTMLDivElement>(null);

  // Sürükleme bilgisi — React state DEĞİL, ref (her frame güncel + closure sorunu yok)
  const drag = useRef<{
    startY: number;
    base: number;
    mode: DragMode;
    fromHandle: boolean;
    draggable: boolean;   // bu dokunuştan panel sürüklenebilir mi (full'da içerik kayar → false)
    currentTranslate: number;
  } | null>(null);

  const [dragTranslate, setDragTranslate] = useState<number | null>(null);
  const dragging = dragTranslate !== null;
  const translate = dragTranslate ?? anchors[state];

  // ─── Pointer Handlers ───
  // KRİTİK: pointerdown'da pointer'ı YAKALAMA ve dragTranslate'i SET ETME. Önce hareket
  // bekle (DRAG_THRESHOLD). Böylece içerikteki butonlara dokunma (tap) yutulmaz → click çalışır.

  function onPointerDown(e: React.PointerEvent) {
    if (e.button != null && e.button !== 0) return;
    const fromHandle = !!(e.target as HTMLElement).closest('[data-sheet-handle]');
    // Full'da içerik native kayar → paneli sadece tutamaçtan sürükle.
    const draggable = fromHandle || state !== 'full';
    drag.current = {
      startY: e.clientY,
      base: anchors[state],
      mode: 'pending',
      fromHandle,
      draggable,
      currentTranslate: anchors[state],
    };
  }

  function onPointerMove(e: React.PointerEvent) {
    const d = drag.current;
    if (!d) return;

    const dy = e.clientY - d.startY;

    if (d.mode === 'pending') {
      if (!d.draggable) return;                    // full içerik → bırak native kaysın
      if (Math.abs(dy) < DRAG_THRESHOLD) return;   // henüz hareket yok → tap olabilir, bekle
      // Gerçek sürükleme başladı: artık yakala. startY'yi sıfırla → sıçrama olmasın.
      d.mode = 'sheet';
      d.base = anchors[state];
      d.startY = e.clientY;
      d.currentTranslate = d.base;
      setDragTranslate(d.base);
      try { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } catch { /* */ }
      return;
    }

    if (d.mode !== 'sheet') return;

    let t = d.base + (e.clientY - d.startY);
    // Üst/alt sınırlarda lastikli direnç
    if (t < anchors.full) t = anchors.full + (t - anchors.full) / 4;
    if (t > anchors.peek) t = anchors.peek + (t - anchors.peek) / 4;

    d.currentTranslate = t;
    setDragTranslate(t);
  }

  function endDrag() {
    const d = drag.current;
    drag.current = null;
    if (!d) { setDragTranslate(null); return; }

    // Hareket etmedi (tap)
    if (d.mode !== 'sheet') {
      // Tutamağa dokunma → aç/kapa kestirmesi. İçeriğe dokunma → hiçbir şey (click geçsin).
      if (d.fromHandle) setState(state === 'peek' ? 'half' : 'peek');
      setDragTranslate(null);
      return;
    }

    const t = d.currentTranslate;
    const delta = t - d.base; // + aşağı, - yukarı

    // En yakın durağı bul
    const startIdx = STATES.indexOf(state);
    let nearestIdx = startIdx;
    let bestDist = Infinity;
    STATES.forEach((s, i) => {
      const dist = Math.abs(anchors[s] - t);
      if (dist < bestDist) { bestDist = dist; nearestIdx = i; }
    });

    // Belirgin bir sürüklemede yöne göre en az bir kademe hareket garanti
    let targetIdx: number;
    if (Math.abs(delta) > 40) {
      targetIdx = delta > 0
        ? Math.max(nearestIdx, startIdx + 1)   // aşağı: en az bir in
        : Math.min(nearestIdx, startIdx - 1);  // yukarı: en az bir çık
      targetIdx = Math.min(STATES.length - 1, Math.max(0, targetIdx));
    } else {
      targetIdx = nearestIdx;
    }

    setState(STATES[targetIdx]);
    setDragTranslate(null);
  }

  // Full'da içerik kayabilir (touchAction pan-y); diğer duraklarda tüm panel sürüklenir.
  const contentTouch = state === 'full' ? 'pan-y' : 'none';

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
        ref={handleRef}
        data-sheet-handle
        className="flex shrink-0 touch-none select-none items-center justify-center pb-2 pt-3"
        style={{ touchAction: 'none' }}
      >
        <span className="h-1.5 w-12 rounded-full bg-[var(--kenar)]" />
      </div>
      <div
        ref={contentRef}
        className="flex-1 overflow-y-auto px-4 pb-4"
        style={{
          overscrollBehavior: 'contain',
          touchAction: contentTouch,
        }}
      >
        {children}
      </div>
    </div>
  );
}
