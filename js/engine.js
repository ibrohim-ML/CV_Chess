// Shaxmat qoidalari: taxta, yurishlar, shoh, mat, pat, rokirovka, en passant.
// Bu modul brauzerga, kameraga va ekranga bog'liq emas — faqat ma'lumot bilan ishlaydi,
// shuning uchun Node'da to'g'ridan-to'g'ri test qilinadi (tests/engine.test.js).
//
// Taxta: 8x8 massiv, board[row][col]; row 0 — 8-qator (qoralar), row 7 — 1-qator (oqlar).
// Figura: rang + tur, masalan "wK" (oq shoh), "bP" (qora piyoda); bo'sh katak — null.
// ctx: { castling: {wK, wQ, bK, bQ}, enPassant: {row, col} | null }

const PROMOTION_TYPES = ["Q", "R", "B", "N"];

function createInitialBoard() {
  return [
    ["bR", "bN", "bB", "bQ", "bK", "bB", "bN", "bR"],
    ["bP", "bP", "bP", "bP", "bP", "bP", "bP", "bP"],
    [null, null, null, null, null, null, null, null],
    [null, null, null, null, null, null, null, null],
    [null, null, null, null, null, null, null, null],
    [null, null, null, null, null, null, null, null],
    ["wP", "wP", "wP", "wP", "wP", "wP", "wP", "wP"],
    ["wR", "wN", "wB", "wQ", "wK", "wB", "wN", "wR"]
  ];
}

function inBounds(row, col) {
  return row >= 0 && row < 8 && col >= 0 && col < 8;
}

function pieceColor(piece) {
  return piece ? piece[0] : null;
}

function pieceType(piece) {
  return piece ? piece[1] : null;
}

function isEmptyOnBoard(board, row, col) {
  return inBounds(row, col) && board[row][col] === null;
}

function isEnemyOnBoard(board, row, col, color) {
  if (!inBounds(row, col)) return false;
  const piece = board[row][col];
  return Boolean(piece && pieceColor(piece) !== color);
}

function isFriendlyOnBoard(board, row, col, color) {
  if (!inBounds(row, col)) return false;
  const piece = board[row][col];
  return Boolean(piece && pieceColor(piece) === color);
}

function oppositeColor(color) {
  return color === "w" ? "b" : "w";
}

function createInitialCastling() {
  return { wK: true, wQ: true, bK: true, bQ: true };
}

function collectSlidingMovesOnBoard(board, fromRow, fromCol, color, directions) {
  const moves = [];
  directions.forEach(([dr, dc]) => {
    let row = fromRow + dr;
    let col = fromCol + dc;
    while (inBounds(row, col)) {
      if (isEmptyOnBoard(board, row, col)) {
        moves.push({ row, col });
      } else {
        if (isEnemyOnBoard(board, row, col, color)) moves.push({ row, col });
        break;
      }
      row += dr;
      col += dc;
    }
  });
  return moves;
}

function getPseudoMovesOnBoard(board, fromRow, fromCol, ctx) {
  if (!inBounds(fromRow, fromCol)) return [];
  const piece = board[fromRow][fromCol];
  if (!piece) return [];

  const color = pieceColor(piece);
  const type = pieceType(piece);
  const moves = [];

  if (type === "P") {
    const dir = color === "w" ? -1 : 1;
    const startRow = color === "w" ? 6 : 1;
    const oneStepRow = fromRow + dir;

    if (inBounds(oneStepRow, fromCol) && isEmptyOnBoard(board, oneStepRow, fromCol)) {
      moves.push({ row: oneStepRow, col: fromCol });
      const twoStepRow = fromRow + (2 * dir);
      if (fromRow === startRow && isEmptyOnBoard(board, twoStepRow, fromCol)) {
        moves.push({ row: twoStepRow, col: fromCol });
      }
    }

    const captureCols = [fromCol - 1, fromCol + 1];
    captureCols.forEach((c) => {
      if (!inBounds(oneStepRow, c)) return;
      if (isEnemyOnBoard(board, oneStepRow, c, color)) {
        moves.push({ row: oneStepRow, col: c });
      } else if (ctx && ctx.enPassant && ctx.enPassant.row === oneStepRow && ctx.enPassant.col === c) {
        moves.push({ row: oneStepRow, col: c, enPassant: true });
      }
    });

    return moves;
  }

  if (type === "N") {
    const jumps = [
      [-2, -1], [-2, 1],
      [-1, -2], [-1, 2],
      [1, -2], [1, 2],
      [2, -1], [2, 1]
    ];
    jumps.forEach(([dr, dc]) => {
      const row = fromRow + dr;
      const col = fromCol + dc;
      if (!inBounds(row, col)) return;
      if (!isFriendlyOnBoard(board, row, col, color)) moves.push({ row, col });
    });
    return moves;
  }

  if (type === "B") {
    return collectSlidingMovesOnBoard(board, fromRow, fromCol, color, [[-1, -1], [-1, 1], [1, -1], [1, 1]]);
  }

  if (type === "R") {
    return collectSlidingMovesOnBoard(board, fromRow, fromCol, color, [[-1, 0], [1, 0], [0, -1], [0, 1]]);
  }

  if (type === "Q") {
    return collectSlidingMovesOnBoard(board, fromRow, fromCol, color, [
      [-1, -1], [-1, 1], [1, -1], [1, 1],
      [-1, 0], [1, 0], [0, -1], [0, 1]
    ]);
  }

  if (type === "K") {
    for (let dr = -1; dr <= 1; dr += 1) {
      for (let dc = -1; dc <= 1; dc += 1) {
        if (dr === 0 && dc === 0) continue;
        const row = fromRow + dr;
        const col = fromCol + dc;
        if (!inBounds(row, col)) continue;
        if (!isFriendlyOnBoard(board, row, col, color)) moves.push({ row, col });
      }
    }

    const homeRow = color === "w" ? 7 : 0;
    const rights = ctx && ctx.castling;
    if (rights && fromRow === homeRow && fromCol === 4) {
      const enemy = oppositeColor(color);
      const rook = color + "R";
      const safe = (c) => !isSquareUnderAttack(board, homeRow, c, enemy);
      if (safe(4)) {
        if (rights[color + "K"] && board[homeRow][7] === rook &&
            board[homeRow][5] === null && board[homeRow][6] === null &&
            safe(5) && safe(6)) {
          moves.push({ row: homeRow, col: 6, castle: "K" });
        }
        if (rights[color + "Q"] && board[homeRow][0] === rook &&
            board[homeRow][1] === null && board[homeRow][2] === null && board[homeRow][3] === null &&
            safe(3) && safe(2)) {
          moves.push({ row: homeRow, col: 2, castle: "Q" });
        }
      }
    }
    return moves;
  }

  return moves;
}

function isPromotionMove(piece, to) {
  return (piece === "wP" && to.row === 0) || (piece === "bP" && to.row === 7);
}

function cloneBoard(board) {
  return board.map((row) => row.slice());
}

function applyMoveOnBoard(board, from, to, promoType = "Q") {
  const nextBoard = cloneBoard(board);
  const movingPiece = nextBoard[from.row][from.col];
  nextBoard[from.row][from.col] = null;

  if (to.enPassant) {
    // Olingan piyoda maqsad katakda emas, yurgan piyoda yonida turadi.
    nextBoard[from.row][to.col] = null;
  }

  if (to.castle === "K") {
    nextBoard[from.row][5] = nextBoard[from.row][7];
    nextBoard[from.row][7] = null;
  } else if (to.castle === "Q") {
    nextBoard[from.row][3] = nextBoard[from.row][0];
    nextBoard[from.row][0] = null;
  }

  if (isPromotionMove(movingPiece, to)) {
    nextBoard[to.row][to.col] = pieceColor(movingPiece) + promoType;
  } else {
    nextBoard[to.row][to.col] = movingPiece;
  }

  return nextBoard;
}

function findKing(board, color) {
  const king = color + "K";
  for (let row = 0; row < 8; row += 1) {
    for (let col = 0; col < 8; col += 1) {
      if (board[row][col] === king) return { row, col };
    }
  }
  return null;
}

function isSquareUnderAttack(board, targetRow, targetCol, attackerColor) {
  for (let row = 0; row < 8; row += 1) {
    for (let col = 0; col < 8; col += 1) {
      const piece = board[row][col];
      if (!piece || pieceColor(piece) !== attackerColor) continue;

      const type = pieceType(piece);

      if (type === "P") {
        const dir = attackerColor === "w" ? -1 : 1;
        if (row + dir === targetRow && (col - 1 === targetCol || col + 1 === targetCol)) {
          return true;
        }
        continue;
      }

      if (type === "N") {
        const jumps = [
          [-2, -1], [-2, 1],
          [-1, -2], [-1, 2],
          [1, -2], [1, 2],
          [2, -1], [2, 1]
        ];
        if (jumps.some(([dr, dc]) => row + dr === targetRow && col + dc === targetCol)) {
          return true;
        }
        continue;
      }

      if (type === "K") {
        if (Math.abs(row - targetRow) <= 1 && Math.abs(col - targetCol) <= 1) {
          return true;
        }
        continue;
      }

      const directions = [];
      if (type === "B" || type === "Q") {
        directions.push([-1, -1], [-1, 1], [1, -1], [1, 1]);
      }
      if (type === "R" || type === "Q") {
        directions.push([-1, 0], [1, 0], [0, -1], [0, 1]);
      }

      for (let i = 0; i < directions.length; i += 1) {
        const [dr, dc] = directions[i];
        let r = row + dr;
        let c = col + dc;
        while (inBounds(r, c)) {
          if (r === targetRow && c === targetCol) return true;
          if (board[r][c] !== null) break;
          r += dr;
          c += dc;
        }
      }
    }
  }
  return false;
}

function isKingInCheck(color, board) {
  const kingPos = findKing(board, color);
  if (!kingPos) return false;
  const attacker = color === "w" ? "b" : "w";
  return isSquareUnderAttack(board, kingPos.row, kingPos.col, attacker);
}

function getKingSafeMoves(board, fromRow, fromCol, ctx) {
  const piece = board[fromRow][fromCol];
  if (!piece) return [];
  const color = pieceColor(piece);
  const pseudoMoves = getPseudoMovesOnBoard(board, fromRow, fromCol, ctx);
  return pseudoMoves.filter((to) => {
    const nextBoard = applyMoveOnBoard(board, { row: fromRow, col: fromCol }, to);
    return !isKingInCheck(color, nextBoard);
  });
}

function hasAnyLegalMoves(color, board, ctx) {
  for (let row = 0; row < 8; row += 1) {
    for (let col = 0; col < 8; col += 1) {
      const piece = board[row][col];
      if (!piece || pieceColor(piece) !== color) continue;
      if (getKingSafeMoves(board, row, col, ctx).length > 0) return true;
    }
  }
  return false;
}

// Mat qo'yib bo'lmaydigan material: faqat shohlar yoki shoh + bitta ot/fil.
function isInsufficientMaterial(board) {
  const others = [];
  board.forEach((rowArr) => rowArr.forEach((piece) => {
    if (piece && pieceType(piece) !== "K") others.push(pieceType(piece));
  }));
  if (others.length === 0) return true;
  return others.length === 1 && (others[0] === "N" || others[0] === "B");
}

// Piyoda oxirgi qatorga yetganda tanlov katakchalari: maqsad ustunida markazga qarab 4 ta katak.
function getPromotionOptions(promotion) {
  const { to, color } = promotion;
  const step = color === "w" ? 1 : -1;
  return PROMOTION_TYPES.map((type, i) => ({ row: to.row + (i * step), col: to.col, type, piece: color + type }));
}

// Yurishdan keyin rokirovka huquqlari: shoh yursa — ikkala tomon, rux burchakdan ketsa
// yoki burchakda olinsa — o'sha tomon yo'qoladi. Yangi obyekt qaytaradi.
function nextCastlingRights(rights, from, to, movingPiece) {
  const next = { ...rights };
  if (movingPiece === "wK") { next.wK = false; next.wQ = false; }
  if (movingPiece === "bK") { next.bK = false; next.bQ = false; }
  [from, to].forEach((sq) => {
    if (sq.row === 7 && sq.col === 0) next.wQ = false;
    if (sq.row === 7 && sq.col === 7) next.wK = false;
    if (sq.row === 0 && sq.col === 0) next.bQ = false;
    if (sq.row === 0 && sq.col === 7) next.bK = false;
  });
  return next;
}

// Piyoda ikki katak yursa, uning ortidagi katak en passant uchun ochiq bo'ladi.
function nextEnPassant(movingPiece, from, to) {
  return (pieceType(movingPiece) === "P" && Math.abs(to.row - from.row) === 2)
    ? { row: (from.row + to.row) / 2, col: from.col }
    : null;
}

// Pozitsiya kaliti: figuralar, navbat, rokirovka huquqlari va haqiqatan mumkin bo'lgan en passant.
// FIDE bo'yicha pozitsiya takrori uchun shularning hammasi bir xil bo'lishi kerak.
function positionKey(board, turn, ctx) {
  const pieces = board.map((row) => row.map((p) => p || "-").join("")).join("/");
  const rights = ["wK", "wQ", "bK", "bQ"].filter((r) => ctx.castling && ctx.castling[r]).join("");
  const ep = ctx.enPassant && canCaptureEnPassant(board, turn, ctx) ? ctx.enPassant.row + "" + ctx.enPassant.col : "";
  return [pieces, turn, rights, ep].join(" ");
}

function canCaptureEnPassant(board, turn, ctx) {
  const row = ctx.enPassant.row + (turn === "w" ? 1 : -1);
  return [ctx.enPassant.col - 1, ctx.enPassant.col + 1].some((col) => inBounds(row, col)
    && board[row][col] === turn + "P"
    && getKingSafeMoves(board, row, col, ctx).some((m) => m.enPassant));
}

// 50 yurish qoidasi hisobi: piyoda yurishi yoki olish uni noldan boshlaydi. board — yurishdan OLDINGI taxta.
function nextHalfmoves(halfmoves, board, from, to) {
  const resets = pieceType(board[from.row][from.col]) === "P" || board[to.row][to.col] !== null;
  return resets ? 0 : halfmoves + 1;
}

// Oxirgi pozitsiya o'yin davomida necha marta uchragan.
function countRepetitions(history) {
  const last = history[history.length - 1];
  return history.filter((key) => key === last).length;
}

// Pozitsiya holati: qaysi shohlar shoh ostida va o'yin tugaganmi.
// status: "ongoing" | "checkmate" | "stalemate" | "insufficient" | "repetition" | "fifty"; winner — faqat mat bo'lsa.
// repetitions — shu pozitsiya necha marta uchradi, halfmoves — piyoda yurishi va olishsiz o'tgan yarim yurishlar.
function evaluatePosition(board, turn, ctx, { repetitions = 1, halfmoves = 0 } = {}) {
  const checks = [];
  ["w", "b"].forEach((color) => {
    const kingPos = findKing(board, color);
    if (kingPos && isSquareUnderAttack(board, kingPos.row, kingPos.col, oppositeColor(color))) {
      checks.push(kingPos);
    }
  });
  const inCheck = isKingInCheck(turn, board);
  const canMove = hasAnyLegalMoves(turn, board, ctx);
  let status = "ongoing";
  if (inCheck && !canMove) status = "checkmate";
  else if (!canMove) status = "stalemate";
  else if (isInsufficientMaterial(board)) status = "insufficient";
  else if (repetitions >= 3) status = "repetition";
  else if (halfmoves >= 100) status = "fifty";
  return { checks, status, winner: status === "checkmate" ? oppositeColor(turn) : null };
}

export {
  PROMOTION_TYPES,
  createInitialBoard,
  createInitialCastling,
  inBounds,
  pieceColor,
  pieceType,
  oppositeColor,
  getPseudoMovesOnBoard,
  getKingSafeMoves,
  hasAnyLegalMoves,
  applyMoveOnBoard,
  isPromotionMove,
  isSquareUnderAttack,
  isKingInCheck,
  isInsufficientMaterial,
  findKing,
  getPromotionOptions,
  nextCastlingRights,
  nextEnPassant,
  positionKey,
  nextHalfmoves,
  countRepetitions,
  evaluatePosition
};
