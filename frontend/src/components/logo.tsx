import logoAcik from '../assets/brand/atla-logo.svg';
import logoKoyu from '../assets/brand/atla-logo-koyu.svg';
import { APP_NAME } from '../lib/brand';

/** Atla! yazı logosu. `koyu` = koyu zemin (gece modu / kurumsal) sürümü. */
export function Logo({ koyu = false, className = 'h-10 w-auto' }: { koyu?: boolean; className?: string }) {
  return <img src={koyu ? logoKoyu : logoAcik} alt={APP_NAME} className={className} draggable={false} />;
}
