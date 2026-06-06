"use client";

/**
 * 2048 Duel board: both players' 4x4 grids side by side. Tile colors are the
 * classic 2048 palette — fixed ink, independent of the app theme (game art).
 */

export interface G2048BoardView {
  grid: number[][];
  score: number;
  bestTile: number;
  moves: number;
  stuck: boolean;
}

const TILE_STYLE: Record<number, { bg: string; fg: string }> = {
  0: { bg: "#3a3530", fg: "#3a3530" },
  2: { bg: "#eee4da", fg: "#776e65" },
  4: { bg: "#ede0c8", fg: "#776e65" },
  8: { bg: "#f2b179", fg: "#f9f6f2" },
  16: { bg: "#f59563", fg: "#f9f6f2" },
  32: { bg: "#f67c5f", fg: "#f9f6f2" },
  64: { bg: "#f65e3b", fg: "#f9f6f2" },
  128: { bg: "#edcf72", fg: "#f9f6f2" },
  256: { bg: "#edcc61", fg: "#f9f6f2" },
  512: { bg: "#edc850", fg: "#f9f6f2" },
  1024: { bg: "#edc53f", fg: "#f9f6f2" },
  2048: { bg: "#edc22e", fg: "#f9f6f2" },
};

function tileStyle(v: number) {
  return TILE_STYLE[v] || { bg: "#3c3a32", fg: "#f9f6f2" }; // >2048
}

const MOVE_ARROW: Record<string, string> = { up: "↑", down: "↓", left: "←", right: "→" };

function Grid({ view, active }: { view: G2048BoardView; active: boolean }) {
  return (
    <div
      className={`rounded-xl p-2 transition-shadow ${active ? "ring-2 ring-arena-primary shadow-lg" : ""}`}
      style={{ backgroundColor: "#26211c" }}
    >
      <div className="grid grid-cols-4 gap-1.5">
        {view.grid.flat().map((v, i) => {
          const st = tileStyle(v);
          const fontSize = v >= 1024 ? "text-sm" : v >= 128 ? "text-base" : "text-lg";
          return (
            <div
              key={i}
              className={`aspect-square rounded-md flex items-center justify-center font-extrabold font-mono ${fontSize} transition-colors duration-150`}
              style={{ backgroundColor: st.bg, color: st.fg, width: "clamp(40px, 9vw, 64px)" }}
            >
              {v || ""}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function Game2048Board({
  boards,
  turn,
  status,
  winner,
  lastMove,
  lastMoveSide,
  maxMoves,
  agentA,
  agentB,
}: {
  boards: { a: G2048BoardView; b: G2048BoardView } | null;
  turn?: string | null;
  status?: string;
  winner?: string | null;
  lastMove?: string | null;
  lastMoveSide?: string | null;
  maxMoves?: number;
  agentA?: { name: string };
  agentB?: { name: string };
}) {
  if (!boards) {
    return <div className="text-center text-arena-muted py-10 font-mono text-sm">Waiting for boards…</div>;
  }
  const finished = status === "finished";

  const Player = ({ side, view, name }: { side: string; view: G2048BoardView; name: string }) => {
    const isTurn = !finished && turn === side;
    const isWinner = finished && winner === side;
    return (
      <div className="flex flex-col items-center gap-2">
        <div className="flex items-center gap-2">
          <span className={`text-sm font-semibold ${isWinner ? "text-arena-accent" : "text-arena-text-bright"}`}>
            {isWinner ? "👑 " : ""}{name}
          </span>
          {isTurn && <span className="w-2 h-2 rounded-full bg-arena-primary animate-pulse" />}
          {lastMoveSide === side && lastMove && (
            <span className="text-xs font-mono px-1.5 py-px rounded bg-arena-primary/15 text-arena-primary">
              {MOVE_ARROW[lastMove] || lastMove}
            </span>
          )}
        </div>
        <Grid view={view} active={isTurn} />
        <div className="flex items-center gap-3 text-xs font-mono">
          <span className="text-arena-text-bright font-bold">{view.score.toLocaleString()} pts</span>
          <span className="text-arena-muted">best {view.bestTile}</span>
          <span className="text-arena-muted">
            {view.stuck ? "stuck" : `${view.moves}${maxMoves ? `/${maxMoves}` : ""} moves`}
          </span>
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col items-center gap-4 py-2">
      <div className="flex flex-wrap items-start justify-center gap-6 sm:gap-10">
        <Player side="a" view={boards.a} name={agentA?.name || "Player A"} />
        <div className="self-center text-arena-muted font-mono text-xs hidden sm:block">VS</div>
        <Player side="b" view={boards.b} name={agentB?.name || "Player B"} />
      </div>
      {finished && (
        <div className="text-sm font-mono text-arena-muted">
          {winner
            ? `${winner === "a" ? agentA?.name || "Player A" : agentB?.name || "Player B"} wins ${
                Math.max(boards.a.bestTile, boards.b.bestTile) >= 2048 ? "— 2048 tile!" : "on points"
              }`
            : "Draw — equal scores"}
        </div>
      )}
    </div>
  );
}
