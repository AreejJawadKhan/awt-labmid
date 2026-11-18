import { Badge, Bar, Button, Roll, Stage, States, Text, Window } from '../kit';
import { FlaskConical } from 'lucide-react';
import './demo.css';

// Sign-in hero (stageshow, adapted from the table-edit gold):
// a student requests an oscilloscope, the count rolls 3 -> 2, the loan lands
// as Pending, staff confirm it live (no cursor: it's someone else acting),
// then it's Completed and the unit rolls back 2 -> 3, which is the visible cause of
// the loop's reset. Real strings: the title, three items, their counts, the
// button and the loan card. Everything else is filler.

const ITEMS = [
  { name: 'Digital Oscilloscope', cat: 'Electronics', total: 3, focal: true },
  { name: 'Arduino Uno Kit', cat: 'Electronics', total: 10, avail: 8 },
  { name: 'Raspberry Pi 4', cat: 'Computing', total: 5, avail: 5 },
];

const initial = { requested: false, avail: 3, card: false, status: 'pending' };
const POSTER = { requested: true, avail: 2, card: true, status: 'confirmed' };
const REST = { wide: { x: 590, y: 330 }, compact: { x: 300, y: 300 } };

async function script(a) {
  await a.wait(800);
  a.mark('request');
  await a.move('request');
  await a.wait(250);
  await a.click();
  await a.set({ requested: true });
  // The cause lands, then its effect: the count rolls a beat later (Roll delay)
  await a.set({ avail: 2 });
  await a.wait(500);
  a.mark('pending');
  await a.set({ card: true });
  await a.move('rest');
  await a.wait(1800);
  // Staff confirm from their dashboard; the student sees it live
  a.mark('confirmed');
  await a.set({ status: 'confirmed' });
  await a.wait(2600);
  // Returned: completed, and the unit goes back on the shelf
  a.mark('completed');
  await a.set({ status: 'completed', avail: 3 });
  await a.wait(2000);
  await a.set({ card: false, requested: false });
  await a.wait(700);
  await a.snap({ status: 'pending' });
  await a.wait(300);
}

function Sidebar() {
  return (
    <div className="bd-side">
      <div className="bd-nav bd-nav--on">
        <FlaskConical size={14} strokeWidth={2} aria-hidden />
        <span>Equipment</span>
      </div>
      {[58, 46, 64].map((w, i) => (
        <div className="bd-nav" key={i}>
          <Bar w={14} h={14} r={4} tone={2} />
          <Bar w={w} h={6} tone={2} />
        </div>
      ))}
    </div>
  );
}

export default function BookingDemo() {
  return (
    <Stage
      width={640}
      height={380}
      compact={{ below: 560, width: 358, height: 430 }}
      initial={initial}
      poster={POSTER}
      script={script}
      cursor={{ at: REST }}
      accent="#1E3A5F"
      greys="cool"
      tokens={{ '--ss-font': "'Source Sans 3', system-ui, sans-serif" }}
      className="bd"
    >
      {(s, _rect, layout) => (
        <>
          <Window
            className="bd-win"
            title="Lab equipment"
            sidebar={layout === 'wide' ? <Sidebar /> : undefined}
            sidebarWidth={130}
          >
            <div className="bd-body">
              {ITEMS.map((it) => {
                const avail = it.focal ? s.avail : it.avail;
                return (
                  <div className="bd-row" key={it.name}>
                    <div className="bd-item">
                      <Text className="bd-name">{it.name}</Text>
                      <Text filler className="bd-cat">{it.cat}</Text>
                    </div>
                    <div className="bd-count">
                      {it.focal ? <Roll delay={250}>{String(avail)}</Roll> : <span>{avail}</span>}
                      <span className="bd-of">/ {it.total}</span>
                    </div>
                    {it.focal ? (
                      <Button
                        data-target="request"
                        data-cursor="pointer"
                        variant={s.requested ? 'secondary' : 'primary'}
                        size="small"
                      >
                        {s.requested ? 'Requested' : 'Request'}
                      </Button>
                    ) : (
                      <span />
                    )}
                  </div>
                );
              })}
              <div className="bd-row">
                <div className="bd-item">
                  <Bar w={112} h={7} tone={3} />
                  <Bar w={64} h={5} tone={2} />
                </div>
                <Bar w={30} h={7} tone={2} />
                <span />
              </div>
            </div>
          </Window>

          <div className="bd-loan" data-show={s.card || undefined} aria-hidden={!s.card}>
            <div className="bd-loan-top">
              <span className="bd-loan-id">Loan #24</span>
              <States
                value={s.status}
                align="end"
                states={{
                  pending: <Badge tone="warning" dot>Pending</Badge>,
                  confirmed: <Badge tone="accent" dot>Confirmed</Badge>,
                  completed: <Badge tone="success" dot>Completed</Badge>,
                }}
              />
            </div>
            <div className="bd-loan-what">Digital Oscilloscope</div>
            <div className="bd-loan-foot">
              <Bar w={70} h={5} tone={2} />
              <Bar w={40} h={5} tone={2} />
            </div>
          </div>

          <span data-target="rest" style={{ position: 'absolute', left: REST[layout].x, top: REST[layout].y }} />
        </>
      )}
    </Stage>
  );
}
