import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { getEventImage, getMockEvents } from '../mock/events';
import { useAppStore } from '../store/app-store';
import type { AppMode } from '../types/api';

type EventFilter = 'all' | 'today' | 'week' | 'budget';

function isSameDay(date: Date, compare: Date) {
  return date.getFullYear() === compare.getFullYear()
    && date.getMonth() === compare.getMonth()
    && date.getDate() === compare.getDate();
}

function withinDays(date: Date, days: number) {
  const now = new Date();
  const diff = date.getTime() - now.getTime();
  return diff >= 0 && diff <= days * 24 * 60 * 60 * 1000;
}

function excerpt(text: string, max = 96) {
  return text.length > max ? `${text.slice(0, max - 3)}...` : text;
}

function priceLabel(amount: number, mode: AppMode) {
  return mode === 'corporate' ? 'Sirket karsilar' : `${amount.toFixed(0)} TL`;
}

function dateLabel(date: Date) {
  return date.toLocaleDateString('tr-TR', { day: '2-digit', month: 'short' });
}

function timeLabel(date: Date) {
  return date.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
}

type VenueMarkDefinition = {
  short: string;
  label: string;
  bg: string;
  border: string;
  text: string;
};

const venueMarkCatalog: Array<{ match: string; mark: VenueMarkDefinition }> = [
  {
    match: 'Kordon',
    mark: { short: 'KD', label: 'Kordon', bg: '#D96C4A', border: '#C85A37', text: '#FFF7F2' },
  },
  {
    match: 'Kucukpark',
    mark: { short: 'KP', label: 'Kucukpark', bg: '#7A8B76', border: '#62715E', text: '#F8FBF7' },
  },
  {
    match: 'Bostanli',
    mark: { short: 'BS', label: 'Bostanli', bg: '#2A4A6A', border: '#213A53', text: '#EEF4FA' },
  },
  {
    match: 'Cigli',
    mark: { short: 'CG', label: 'Cigli', bg: '#A8664D', border: '#8D5440', text: '#FFF5F0' },
  },
  {
    match: 'Bornova Halisaha',
    mark: { short: 'BH', label: 'Halisaha', bg: '#5E7D56', border: '#4E6848', text: '#F5FBF2' },
  },
  {
    match: 'Mavisehir',
    mark: { short: 'MV', label: 'Mavisehir', bg: '#466B87', border: '#35566E', text: '#EEF6FC' },
  },
];

function getVenueMark(name?: string): VenueMarkDefinition {
  if (!name) {
    return { short: 'ET', label: 'Etkinlik', bg: '#5C5852', border: '#4C4843', text: '#F9F6F0' };
  }

  const matched = venueMarkCatalog.find((entry) => name.includes(entry.match));
  return matched?.mark ?? { short: name.slice(0, 2).toUpperCase(), label: name, bg: '#5C5852', border: '#4C4843', text: '#F9F6F0' };
}

function VenueMark({ name, compact = false }: { name?: string; compact?: boolean }) {
  const mark = getVenueMark(name);
  const sizeClass = compact ? 'h-11 w-11' : 'h-14 w-14';

  return (
    <div
      className={`flex shrink-0 flex-col items-center justify-center rounded-[14px] border ${sizeClass}`}
      style={{ backgroundColor: mark.bg, borderColor: mark.border, color: mark.text }}
    >
      <span className="text-sm font-semibold">{mark.short}</span>
      {!compact ? (
        <span className="mt-0.5 max-w-full truncate px-1 text-[9px] uppercase tracking-[0.04em]">{mark.label}</span>
      ) : null}
    </div>
  );
}

function EventPoster({
  imageUrl,
  title,
  compact = false,
  muted = false,
}: {
  imageUrl: string;
  title: string;
  compact?: boolean;
  muted?: boolean;
}) {
  const heightClass = compact ? 'h-full w-[84px]' : 'h-[136px] w-full';

  return (
    <div className={`overflow-hidden rounded-[14px] ${heightClass}`}>
      <img
        src={imageUrl}
        alt={title}
        className={`h-full w-full object-cover ${muted ? 'grayscale-[0.15] saturate-[0.72] brightness-[0.88]' : ''}`}
        loading="lazy"
      />
    </div>
  );
}

export function EventsPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const mode = useAppStore((state) => state.mode);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<EventFilter>('all');

  const banner = location.state?.message as string | undefined;

  useEffect(() => {
    setFilter('all');
  }, [mode]);

  const sourceEvents = useMemo(() => getMockEvents(mode), [mode]);

  const cards = useMemo(
    () =>
      sourceEvents.map((event) => {
        const eventDate = new Date(event.eventDate);
        const occupancy = Math.min(92, 32 + ((event.id * 17) % 51));

        return {
          ...event,
          eventDateObj: eventDate,
          remainingSeats: Math.max(event.capacity - Math.round((event.capacity * occupancy) / 100), 1),
          occupancy,
          isToday: isSameDay(eventDate, new Date()),
          isThisWeek: withinDays(eventDate, 7),
          descriptionPreview: excerpt(event.description),
        };
      }),
    [sourceEvents],
  );

  const filteredCards = useMemo(
    () =>
      cards.filter((event) => {
        const query = search.trim().toLocaleLowerCase('tr-TR');
        const matchesSearch =
          !query
          || [event.title, event.venueName, event.companyName, event.description, event.chainLabel]
            .filter(Boolean)
            .some((value) => value?.toLocaleLowerCase('tr-TR').includes(query));

        if (!matchesSearch) {
          return false;
        }

        if (filter === 'today') {
          return event.isToday;
        }

        if (filter === 'week') {
          return event.isThisWeek;
        }

        if (filter === 'budget') {
          return event.prepaidAmount <= 200;
        }

        return true;
      }),
    [cards, filter, search],
  );

  const featuredEvent = filteredCards[0] ?? cards[0] ?? null;
  const remainingEvents = featuredEvent
    ? filteredCards.filter((event) => event.id !== featuredEvent.id)
    : filteredCards;

  const stats = useMemo(
    () => [
      { label: 'Yaklasan', value: String(cards.length) },
      { label: 'Bu hafta', value: String(cards.filter((event) => event.isThisWeek).length) },
      {
        label: 'Mekan',
        value: String(new Set(cards.map((event) => event.venueName ?? event.companyName ?? 'Platform')).size),
      },
    ],
    [cards],
  );

  const filterOptions: Array<{ id: EventFilter; label: string }> =
    mode === 'corporate'
      ? [
          { id: 'all', label: 'Tum akis' },
          { id: 'today', label: 'Bugun' },
          { id: 'week', label: 'Bu hafta' },
        ]
      : [
          { id: 'all', label: 'Tum akis' },
          { id: 'today', label: 'Bugun' },
          { id: 'week', label: 'Bu hafta' },
          { id: 'budget', label: '200 TL alti' },
        ];

  return (
    <div className="space-y-5">
      <section className="space-y-3">
        <div className="space-y-1">
          <h1 className="text-[24px] font-semibold text-[var(--baslik)]">Etkinlikler</h1>
          <p className="text-sm text-[var(--altmetin)]">
            {mode === 'corporate'
              ? 'Seminer, ogle yemegi ve ekip bulusmalari'
              : 'Mekanli bulusmalar, spor ve kafe akislari'}
          </p>
        </div>

        <input
          className="h-[42px] w-full rounded-[14px] border border-[var(--kenar)] bg-[var(--kart)] px-4 text-sm text-[var(--baslik)] outline-none placeholder:text-[var(--altmetin)]"
          placeholder="Etkinlik, mekan veya ilce ara..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />

        <div className="flex gap-2 overflow-x-auto pb-1">
          {filterOptions.map((option) => (
            <button
              key={option.id}
              type="button"
              className={`h-9 shrink-0 rounded-full border px-4 text-sm font-medium ${
                filter === option.id
                  ? mode === 'corporate'
                    ? 'border-[var(--corp-accent)] bg-[rgba(42,74,106,0.16)] text-[var(--baslik)]'
                    : 'border-[var(--kiremit)] bg-[var(--kiremit)] text-white'
                  : 'border-[var(--kenar)] bg-[var(--kart)] text-[var(--baslik)]'
              }`}
              onClick={() => setFilter(option.id)}
            >
              {option.label}
            </button>
          ))}
        </div>

        {banner ? (
          <div className="rounded-[14px] border border-[var(--adacayi)]/40 bg-[var(--kart)] px-4 py-3 text-sm text-[var(--baslik)]">
            {banner}
          </div>
        ) : null}
      </section>

      <section className="grid grid-cols-3 gap-2">
        {stats.map((item) => (
          <div
            key={item.label}
            className={`rounded-[14px] border border-[var(--kenar)] px-3 py-3 ${
              mode === 'corporate' ? 'bg-[var(--koyu-kart)]' : 'bg-[var(--kart)]'
            }`}
          >
            <p className="text-[11px] text-[var(--altmetin)]">{item.label}</p>
            <strong className="mt-1 block text-lg font-semibold text-[var(--baslik)]">{item.value}</strong>
          </div>
        ))}
      </section>

      {featuredEvent ? (
        <section
          className={`overflow-hidden rounded-[16px] border border-[var(--kenar)] ${
            mode === 'corporate' ? 'bg-[var(--koyu-kart)]' : 'bg-[var(--kart)]'
          }`}
        >
          <div className="relative">
            <EventPoster
              imageUrl={getEventImage(featuredEvent)}
              title={featuredEvent.title}
              muted={mode === 'corporate'}
            />
            <div
              className={`absolute inset-x-0 bottom-0 h-20 ${
                mode === 'corporate'
                  ? 'bg-gradient-to-t from-[rgba(28,42,58,0.82)] to-transparent'
                  : 'bg-gradient-to-t from-[rgba(28,26,23,0.7)] to-transparent'
              }`}
            />
            <div className="absolute left-4 right-4 top-4 flex items-start justify-between gap-3">
              <p className="rounded-full bg-[rgba(28,26,23,0.58)] px-3 py-1 text-xs uppercase tracking-[0.02em] text-white">
                {featuredEvent.highlight ?? (mode === 'corporate' ? 'Kurumsal secim' : featuredEvent.isToday ? 'Bu aksam' : 'One cikan')}
              </p>
              <span className="rounded-full bg-[rgba(249,246,240,0.92)] px-3 py-1 text-xs font-semibold text-[var(--baslik)]">
                {priceLabel(featuredEvent.prepaidAmount, mode)}
              </span>
            </div>
            {mode === 'individual' ? (
              <div className="absolute bottom-4 left-4">
                <VenueMark name={featuredEvent.venueName} />
              </div>
            ) : null}
          </div>

          <div className="space-y-4 p-4">
            <div className="space-y-2">
              <h2 className="text-[20px] font-semibold text-[var(--baslik)]">{featuredEvent.title}</h2>
              <div className="flex flex-wrap gap-2 text-xs text-[var(--baslik)]">
                <span className="rounded-full border border-[var(--kenar)] px-3 py-1">
                  {featuredEvent.venueName ?? featuredEvent.companyName ?? 'Platform'}
                </span>
                <span className="rounded-full border border-[var(--kenar)] px-3 py-1">
                  {dateLabel(featuredEvent.eventDateObj)} {timeLabel(featuredEvent.eventDateObj)}
                </span>
                <span className="rounded-full border border-[var(--kenar)] px-3 py-1">
                  {featuredEvent.remainingSeats} yer
                </span>
                {featuredEvent.stages?.length ? (
                  <span className="rounded-full border border-[var(--kiremit)] px-3 py-1 text-[var(--kiremit)]">
                    Zincir etkinlik
                  </span>
                ) : null}
              </div>
            </div>

            <p className="text-sm text-[var(--altmetin)]">{excerpt(featuredEvent.description, 84)}</p>
          </div>

          {featuredEvent.stages?.length ? (
            <div className="flex items-center justify-between px-4 text-xs text-[var(--baslik)]">
              <span>{featuredEvent.chainLabel ?? 'Zincir etkinlik'}</span>
              <span>{featuredEvent.stages.length} adim</span>
            </div>
          ) : null}

          <div className="space-y-2 px-4">
            <div className="flex items-center justify-between text-xs text-[var(--altmetin)]">
              <span>Doluluk</span>
              <span>{featuredEvent.remainingSeats} yer kaldi</span>
            </div>
            <div className="h-2 rounded-full bg-[var(--kenar)]">
              <div
                className="h-2 rounded-full bg-[var(--kiremit)]"
                style={{ width: `${featuredEvent.occupancy}%` }}
              />
            </div>
          </div>

          <button
            type="button"
            className={`mx-4 mb-4 h-[42px] w-[calc(100%-32px)] rounded-[14px] text-sm font-semibold ${
              mode === 'corporate'
                ? 'border border-[var(--corp-accent)] bg-[rgba(42,74,106,0.16)] text-[var(--baslik)]'
                : 'bg-[var(--kiremit)] text-white'
            }`}
            onClick={() => navigate(`/events/${featuredEvent.id}`)}
          >
            Detayi ac
          </button>
        </section>
      ) : null}

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-[18px] font-semibold text-[var(--baslik)]">Yaklasan etkinlikler</h2>
          <span className="text-xs text-[var(--altmetin)]">{filteredCards.length} sonuc</span>
        </div>

        {filteredCards.length === 0 ? (
          <div className="rounded-[16px] border border-[var(--kenar)] bg-[var(--kart)] px-4 py-8 text-center text-sm text-[var(--altmetin)]">
            Bu filtre icin uygun etkinlik bulunmuyor.
          </div>
        ) : null}

        {remainingEvents.map((event) => (
          mode === 'individual' ? (
            <article
              key={event.id}
              className="overflow-hidden rounded-[16px] border border-[var(--kenar)] bg-[var(--kart)]"
            >
              <div className="relative">
                <EventPoster imageUrl={getEventImage(event)} title={event.title} />
                <div className="absolute inset-x-0 bottom-0 h-18 bg-gradient-to-t from-[rgba(28,26,23,0.68)] to-transparent" />
                <div className="absolute left-4 right-4 top-4 flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-[rgba(28,26,23,0.56)] px-3 py-1 text-xs text-white">
                      {event.highlight ?? 'One cikan'}
                    </span>
                    {event.stages?.length ? (
                      <span className="rounded-full bg-[rgba(217,108,74,0.92)] px-3 py-1 text-xs font-semibold text-white">
                        Zincir etkinlik
                      </span>
                    ) : null}
                  </div>
                  <span className="rounded-full bg-[rgba(249,246,240,0.92)] px-3 py-1 text-xs font-semibold text-[var(--baslik)]">
                    {priceLabel(event.prepaidAmount, mode)}
                  </span>
                </div>
                <div className="absolute bottom-4 left-4">
                  <VenueMark name={event.venueName} />
                </div>
              </div>

              <div className="space-y-3 p-4">
                <h3 className="text-[18px] font-semibold text-[var(--baslik)]">{event.title}</h3>
                <div className="flex flex-wrap gap-2 text-xs text-[var(--baslik)]">
                  <span className="rounded-full border border-[var(--kenar)] px-3 py-1">
                    {event.venueName ?? 'Platform'}
                  </span>
                  <span className="rounded-full border border-[var(--kenar)] px-3 py-1">
                    {dateLabel(event.eventDateObj)} {timeLabel(event.eventDateObj)}
                  </span>
                  <span className="rounded-full border border-[var(--kenar)] px-3 py-1">
                    {event.remainingSeats} yer
                  </span>
                </div>
                <p className="text-sm text-[var(--altmetin)]">{excerpt(event.description, 84)}</p>

                {event.chainLabel ? (
                  <div className="flex items-center justify-between text-xs text-[var(--altmetin)]">
                    <span>{event.chainLabel}</span>
                    <span>{event.stages?.length} adim</span>
                  </div>
                ) : null}

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-[var(--altmetin)]">
                    <span>{event.remainingSeats} yer kaldi</span>
                    <span>%{event.occupancy} dolu</span>
                  </div>
                  <div className="h-2 rounded-full bg-[var(--kenar)]">
                    <div className="h-2 rounded-full bg-[var(--adacayi)]" style={{ width: `${event.occupancy}%` }} />
                  </div>
                </div>

                <button
                  type="button"
                  className="h-[38px] w-full rounded-[12px] bg-[var(--kiremit)] px-4 text-sm font-semibold text-white"
                  onClick={() => navigate(`/events/${event.id}`)}
                >
                  Rezervasyon
                </button>
              </div>
            </article>
          ) : (
            <article
              key={event.id}
              className="space-y-3 rounded-[16px] border border-[var(--kenar)] bg-[var(--koyu-kart)] p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 space-y-2">
                  <div className="flex items-center gap-2">
                    <h3 className="text-[15px] font-semibold text-[var(--baslik)]">{event.title}</h3>
                    {event.stages?.length ? (
                      <span className="rounded-full border border-[var(--corp-accent)] px-2 py-0.5 text-[10px] text-[var(--altmetin)]">
                        Zincir
                      </span>
                    ) : null}
                  </div>
                  <p className="text-sm text-[var(--altmetin)]">{excerpt(event.description, 64)}</p>
                </div>
                <div className="text-right">
                  <strong className="text-sm font-semibold text-[var(--adacayi)]">
                    {priceLabel(event.prepaidAmount, mode)}
                  </strong>
                  <div className="mt-2 rounded-full border border-[var(--corp-accent)]/60 px-2 py-1 text-[10px] font-semibold text-[var(--altmetin)]">
                    Kurumsal ozel
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 text-xs text-[var(--baslik)]">
                <span className="rounded-full border border-[var(--corp-accent)]/40 px-3 py-1">
                  {event.venueName ?? event.companyName ?? 'Platform'}
                </span>
                <span className="rounded-full border border-[var(--corp-accent)]/40 px-3 py-1">
                  {dateLabel(event.eventDateObj)} {timeLabel(event.eventDateObj)}
                </span>
                <span className="rounded-full border border-[var(--corp-accent)]/40 px-3 py-1">
                  {event.remainingSeats} yer
                </span>
              </div>

              {event.chainLabel ? (
                <div className="flex items-center justify-between text-xs text-[var(--altmetin)]">
                  <span>{event.chainLabel}</span>
                  <span>{event.stages?.length} adim</span>
                </div>
              ) : null}

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-[var(--altmetin)]">
                  <span>{event.remainingSeats} yer kaldi</span>
                  <span>%{event.occupancy} dolu</span>
                </div>
                <div className="h-2 rounded-full bg-[rgba(255,255,255,0.08)]">
                  <div className="h-2 rounded-full bg-[var(--corp-accent)]" style={{ width: `${event.occupancy}%` }} />
                </div>
              </div>

              <button
                type="button"
                className="h-[38px] w-full rounded-[12px] border border-[var(--corp-accent)] bg-[rgba(42,74,106,0.14)] px-4 text-sm font-semibold text-[var(--baslik)]"
                onClick={() => navigate(`/events/${event.id}`)}
              >
                Detayi ac
              </button>
            </article>
          )
        ))}
      </section>
    </div>
  );
}
