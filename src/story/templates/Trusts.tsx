/**
 * Beat 7.4, Registered trusts: how to contribute before to whom.
 *
 * The website code (the book's "to contribute towards our noble initiatives")
 * is the one framed object. The trusts are a list that is only read: names
 * and the registrations printed beside them, with nothing behind a touch, so
 * nothing here is brass but the code.
 */
import { t } from '../content.ts';
import { label as labelRecipe } from '../../theme/recipes.ts';
import { Kicker, Rise } from '../ui.tsx';
import { LeadCode } from './QRWall.tsx';
import type { TrustsProps } from '../types.ts';

const COLUMNS = 3;

export function TrustsBeat({ props }: { props: TrustsProps }) {
  // Filled down each column, so the printed order reads top to bottom.
  // Thirteen names stand 5, 4, 4: the remainder goes to the leading columns.
  const base = Math.floor(props.items.length / COLUMNS);
  const extra = props.items.length % COLUMNS;
  let at = 0;
  const columns = Array.from({ length: COLUMNS }, (_, c) => props.items.slice(at, (at += base + (c < extra ? 1 : 0))));

  return (
    <div className="flex h-full items-center gap-14 px-14 py-8 [--lamp-x:18%] [--lamp-y:46%]">
      <Rise className="flex shrink-0 flex-col pl-4">
        <Kicker className="mb-9">{t('label.scan')}</Kicker>
        <div data-no-swipe>
          <LeadCode linkId={props.qr} size={360} />
        </div>
      </Rise>

      <div className="flex min-w-0 flex-1 flex-col">
        <h1 className="text-display-lg text-ink">{props.headline}</h1>
        {props.standfirst && <p className="mt-2 max-w-[760px] text-body-lg text-ink">{props.standfirst}</p>}
        <div className="mt-7 grid gap-x-8 border-t border-line-strong" style={{ gridTemplateColumns: `repeat(${COLUMNS}, minmax(0, 1fr))` }}>
          {columns.map((column, c) => (
            <ul key={c}>
              {column.map((trust) => (
                <li key={trust.name} className="flex min-h-[104px] flex-col justify-center border-b border-line py-2.5">
                  <span className="text-body leading-snug font-medium text-ink">{trust.name}</span>
                  {trust.tags.length > 0 && (
                    <span className={`${labelRecipe} mt-0.5`}>{trust.tags.map((tag) => t(`tag.${tag}`)).join(' · ')}</span>
                  )}
                </li>
              ))}
            </ul>
          ))}
        </div>
        {/* what the two registrations printed beside the names mean */}
        <p className="mt-4 max-w-[1040px] text-[length:var(--text-label)] leading-snug text-ink-muted">{t('trusts.tagNote')}</p>
      </div>
    </div>
  );
}
