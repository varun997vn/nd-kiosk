/**
 * Beat 7.4, Registered trusts: how to contribute before to whom.
 *
 * The website code (the book's "to contribute towards our noble initiatives")
 * is the one framed object. The trusts are a list that is only read: names
 * and the registrations printed beside them, with nothing behind a touch, so
 * nothing here is brass but the code.
 */
import { t } from '../content.ts';
import { caption as captionRecipe, label as labelRecipe, rowRule } from '../../theme/recipes.ts';
import { Body, Stage } from '../layout.tsx';
import { BeatHeader, Rise } from '../ui.tsx';
import { LeadCode } from './QRWall.tsx';
import type { TrustsProps } from '../types.ts';

/** Three columns, as the grid below is drawn. */
const COLUMNS = 3;

export function TrustsBeat({ props }: { props: TrustsProps }) {
  // Filled down each column, so the printed order reads top to bottom.
  // Thirteen names stand 5, 4, 4: the remainder goes to the leading columns.
  const base = Math.floor(props.items.length / COLUMNS);
  const extra = props.items.length % COLUMNS;
  let at = 0;
  const columns = Array.from({ length: COLUMNS }, (_, c) => props.items.slice(at, (at += base + (c < extra ? 1 : 0))));

  return (
    <Stage className="[--lamp-x:18%] [--lamp-y:46%]" header={
        <BeatHeader headline={props.headline} standfirst={props.standfirst}>
          <p className="text-body-lg text-ink">{t('label.scan')}</p>
        </BeatHeader>
      }
    >
      <Body>
        <Rise className="col-span-4 row-span-6 flex min-w-0 flex-col pt-6">
          <div data-no-swipe>
            <LeadCode linkId={props.qr} size={360} />
          </div>
        </Rise>

        <div className="col-span-8 row-span-6 flex min-w-0 flex-col">
          <div className="grid grid-cols-3 gap-x-gutter border-t border-line-strong">
            {columns.map((column, c) => (
              <ul key={c}>
                {column.map((trust) => (
                  <li key={trust.name} className={`flex min-h-26 flex-col justify-center py-2.5 ${rowRule}`}>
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
          <p className={`mt-4 leading-snug ${captionRecipe}`}>{t('trusts.tagNote')}</p>
        </div>
      </Body>
    </Stage>
  );
}
