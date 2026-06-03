import { useRef, useState, type ReactNode } from 'react';

export type SheetState = 'peek' | 'half' | 'full';

interface BottomSheetProps {
  children: ReactNode;
  initial?: SheetState;
  peekHeight?: number;
  /** Kontrollü kullanım: dışarıdan state ver + değişimi dinle. Verilmezse iç state kullanılır. */
  state?: SheetState;
  onStateChange?: (s: SheetState) => void;
}

export function BottomSheet({ children, initial = 'peek', peekHeight = 160, state: controlledState, onStateChange }: BottomSheetProps) {
  const [internalState, setInternalState] = useState<SheetState>(controlledState ?? initial);
  const state = controlledState ?? internalState;
  const setState = (next: SheetState) => {
    if (controlledState === undefined) setInternalState(next);
    onStateChange?.(next);
  };
  const startY = useRef<number | null>(null);
  const startState = useRef<SheetState>('peek');

  const translateY =
    state === 'peek' ? `calc(100% - ${peekHeight + 52}px)`
    : state === 'half' ? '50%'
    : '0%';

  function onPointerDown(e: React.PointerEvent) {
    startY.current = e.clientY;
    startState.current = state;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  }

  function onPointerUp(e: React.PointerEvent) {
    if (startY.current === null) return;
    const delta = startY.current - e.clientY;
    if (delta > 40) setState(startState.current === 'peek' ? 'half' : 'full');
    else if (delta < -40) setState(startState.current === 'full' ? 'half' : 'peek');
    startY.current = null;
  }

  return (
    <div
      className="absolute bottom-0 left-0 right-0 rounded-t-[24px] bg-[var(--kart)] shadow-[0_-8px_32px_rgba(0,0,0,0.18)]"
      style={{
        transform: `translateY(${translateY})`,
        transition: 'transform 0.3s cubic-bezier(0.32,0.72,0,1)',
        maxHeight: '90vh',
        zIndex: 30,
        paddingBottom: '52px',
      }}
    >
      <div
        className="flex cursor-grab touch-none select-none items-center justify-center py-3"
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
      >
        <div className="h-1 w-10 rounded-full bg-[var(--kenar)]" />
      </div>
      <div className="overflow-y-auto px-4 pb-2">
        {children}
      </div>
    </div>
  );
}
