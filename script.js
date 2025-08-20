class ChessGame {
    constructor() {
        this.board = [];
        this.currentPlayer = 'white';
        this.selectedPiece = null;
        this.validMoves = [];
        this.moveHistory = [];
        this.gameOver = false;
        this.inCheck = false;
        this.checkmate = false;
        
        this.initializeBoard();
        this.setupEventListeners();
        this.updateDisplay();
    }
    
    // 初始化棋盘
    initializeBoard() {
        this.board = [
            ['♜', '♞', '♝', '♛', '♚', '♝', '♞', '♜'],
            ['♟', '♟', '♟', '♟', '♟', '♟', '♟', '♟'],
            ['', '', '', '', '', '', '', ''],
            ['', '', '', '', '', '', '', ''],
            ['', '', '', '', '', '', '', ''],
            ['', '', '', '', '', '', '', ''],
            ['♙', '♙', '♙', '♙', '♙', '♙', '♙', '♙'],
            ['♖', '♘', '♗', '♕', '♔', '♗', '♘', '♖']
        ];
        
        this.renderBoard();
    }
    
    // 渲染棋盘
    renderBoard() {
        const chessBoard = document.getElementById('chess-board');
        chessBoard.innerHTML = '';
        
        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                const square = document.createElement('div');
                square.className = `square ${(row + col) % 2 === 0 ? 'white' : 'black'}`;
                square.dataset.row = row;
                square.dataset.col = col;
                
                if (this.board[row][col]) {
                    const piece = document.createElement('div');
                    piece.className = 'piece';
                    piece.textContent = this.board[row][col];
                    piece.style.color = this.getPieceColor(this.board[row][col]);
                    square.appendChild(piece);
                }
                
                square.addEventListener('click', (e) => this.handleSquareClick(row, col));
                chessBoard.appendChild(square);
            }
        }
    }
    
    // 获取棋子颜色
    getPieceColor(piece) {
        const whitePieces = ['♔', '♕', '♖', '♗', '♘', '♙'];
        return whitePieces.includes(piece) ? '#fff' : '#000';
    }
    
    // 设置事件监听器
    setupEventListeners() {
        document.getElementById('new-game-btn').addEventListener('click', () => this.newGame());
        document.getElementById('reset-btn').addEventListener('click', () => this.resetGame());
        document.getElementById('undo-btn').addEventListener('click', () => this.undoMove());
    }
    
    // 处理方格点击
    handleSquareClick(row, col) {
        if (this.gameOver) return;
        
        const piece = this.board[row][col];
        const isWhitePiece = this.isWhitePiece(piece);
        
        // 如果点击的是当前玩家的棋子
        if (piece && isWhitePiece === (this.currentPlayer === 'white')) {
            this.selectPiece(row, col);
        }
        // 如果已经选择了棋子，尝试移动
        else if (this.selectedPiece && this.isValidMove(this.selectedPiece.row, this.selectedPiece.col, row, col)) {
            this.movePiece(this.selectedPiece.row, this.selectedPiece.col, row, col);
        }
    }
    
    // 选择棋子
    selectPiece(row, col) {
        this.clearHighlights();
        this.selectedPiece = { row, col, piece: this.board[row][col] };
        
        // 高亮选中的棋子
        const square = document.querySelector(`[data-row="${row}"][data-col="${col}"]`);
        square.classList.add('selected');
        
        // 显示有效移动位置
        this.validMoves = this.getValidMoves(row, col);
        this.highlightValidMoves();
    }
    
    // 清除高亮
    clearHighlights() {
        document.querySelectorAll('.square').forEach(square => {
            square.classList.remove('selected', 'valid-move', 'capture');
        });
        this.validMoves = [];
    }
    
    // 高亮有效移动位置
    highlightValidMoves() {
        this.validMoves.forEach(move => {
            const square = document.querySelector(`[data-row="${move.row}"][data-col="${move.col}"]`);
            if (this.board[move.row][move.col]) {
                square.classList.add('capture');
            } else {
                square.classList.add('valid-move');
            }
        });
    }
    
    // 移动棋子
    movePiece(fromRow, fromCol, toRow, toCol) {
        const piece = this.board[fromRow][fromCol];
        const capturedPiece = this.board[toRow][toCol];
        
        // 记录移动
        const move = {
            piece: piece,
            from: { row: fromRow, col: fromCol },
            to: { row: toRow, col: toCol },
            captured: capturedPiece,
            player: this.currentPlayer
        };
        
        // 执行移动
        this.board[toRow][toCol] = piece;
        this.board[fromRow][fromCol] = '';
        
        // 特殊移动：王车易位
        if (piece === '♔' && Math.abs(fromCol - toCol) === 2) {
            this.handleCastling(fromRow, fromCol, toCol);
        }
        
        // 特殊移动：兵升变
        if (piece === '♙' && toRow === 0) {
            this.board[toRow][toCol] = '♕';
        } else if (piece === '♟' && toRow === 7) {
            this.board[toRow][toCol] = '♛';
        }
        
        // 添加到历史记录
        this.moveHistory.push(move);
        
        // 检查将军和将死
        this.checkGameState();
        
        // 切换玩家
        this.currentPlayer = this.currentPlayer === 'white' ? 'black' : 'white';
        
        // 清除选择和高亮
        this.clearHighlights();
        this.selectedPiece = null;
        
        // 更新显示
        this.renderBoard();
        this.updateDisplay();
        this.updateMoveHistory();
    }
    
    // 处理王车易位
    handleCastling(row, fromCol, toCol) {
        if (toCol > fromCol) { // 短易位
            this.board[row][5] = this.board[row][7];
            this.board[row][7] = '';
        } else { // 长易位
            this.board[row][3] = this.board[row][0];
            this.board[row][0] = '';
        }
    }
    
    // 检查游戏状态
    checkGameState() {
        this.inCheck = this.isKingInCheck(this.currentPlayer);
        
        if (this.inCheck) {
            if (this.isCheckmate(this.currentPlayer)) {
                this.checkmate = true;
                this.gameOver = true;
            }
        }
    }
    
    // 检查王是否被将军
    isKingInCheck(player) {
        const king = player === 'white' ? '♔' : '♚';
        let kingRow, kingCol;
        
        // 找到王的位置
        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                if (this.board[row][col] === king) {
                    kingRow = row;
                    kingCol = col;
                    break;
                }
            }
        }
        
        // 检查是否有敌方棋子可以攻击王
        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                const piece = this.board[row][col];
                if (piece && this.isWhitePiece(piece) !== (player === 'white')) {
                    if (this.canAttack(row, col, kingRow, kingCol)) {
                        return true;
                    }
                }
            }
        }
        
        return false;
    }
    
    // 检查是否将死
    isCheckmate(player) {
        // 检查是否有任何合法移动可以解除将军
        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                const piece = this.board[row][col];
                if (piece && this.isWhitePiece(piece) === (player === 'white')) {
                    const validMoves = this.getValidMoves(row, col);
                    for (let move of validMoves) {
                        // 尝试移动
                        const tempPiece = this.board[move.row][move.col];
                        this.board[move.row][move.col] = piece;
                        this.board[row][col] = '';
                        
                        const stillInCheck = this.isKingInCheck(player);
                        
                        // 恢复位置
                        this.board[row][col] = piece;
                        this.board[move.row][move.col] = tempPiece;
                        
                        if (!stillInCheck) {
                            return false;
                        }
                    }
                }
            }
        }
        return true;
    }
    
    // 检查是否可以攻击目标位置
    canAttack(fromRow, fromCol, toRow, toCol) {
        const piece = this.board[fromRow][fromCol];
        return this.isValidMove(fromRow, fromCol, toRow, toCol);
    }
    
    // 获取有效移动位置
    getValidMoves(row, col) {
        const piece = this.board[row][col];
        if (!piece) return [];
        
        const moves = [];
        const isWhite = this.isWhitePiece(piece);
        
        switch (piece) {
            case '♙': // 白兵
            case '♟': // 黑兵
                this.getPawnMoves(row, col, isWhite, moves);
                break;
            case '♖': // 白车
            case '♜': // 黑车
                this.getRookMoves(row, col, moves);
                break;
            case '♘': // 白马
            case '♞': // 黑马
                this.getKnightMoves(row, col, moves);
                break;
            case '♗': // 白象
            case '♝': // 黑象
                this.getBishopMoves(row, col, moves);
                break;
            case '♕': // 白后
            case '♛': // 黑后
                this.getQueenMoves(row, col, moves);
                break;
            case '♔': // 白王
            case '♚': // 黑王
                this.getKingMoves(row, col, moves);
                break;
        }
        
        // 过滤掉会导致自己被将军的移动
        return moves.filter(move => {
            const tempPiece = this.board[move.row][move.col];
            this.board[move.row][move.col] = piece;
            this.board[row][col] = '';
            
            const inCheck = this.isKingInCheck(isWhite ? 'white' : 'black');
            
            this.board[row][col] = piece;
            this.board[move.row][move.col] = tempPiece;
            
            return !inCheck;
        });
    }
    
    // 获取兵的有效移动
    getPawnMoves(row, col, isWhite, moves) {
        const direction = isWhite ? -1 : 1;
        const startRow = isWhite ? 6 : 1;
        
        // 向前移动
        if (this.isValidPosition(row + direction, col) && !this.board[row + direction][col]) {
            moves.push({ row: row + direction, col: col });
            
            // 初始位置可以向前移动两格
            if (row === startRow && !this.board[row + 2 * direction][col]) {
                moves.push({ row: row + 2 * direction, col: col });
            }
        }
        
        // 斜向吃子
        for (let offset of [-1, 1]) {
            const newCol = col + offset;
            if (this.isValidPosition(row + direction, newCol) && 
                this.board[row + direction][newCol] && 
                this.isWhitePiece(this.board[row + direction][newCol]) !== isWhite) {
                moves.push({ row: row + direction, col: newCol });
            }
        }
    }
    
    // 获取车的有效移动
    getRookMoves(row, col, moves) {
        const directions = [[-1, 0], [1, 0], [0, -1], [0, 1]];
        this.getSlidingMoves(row, col, directions, moves);
    }
    
    // 获取马的有效移动
    getKnightMoves(row, col, moves) {
        const offsets = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
        
        for (let [rowOffset, colOffset] of offsets) {
            const newRow = row + rowOffset;
            const newCol = col + colOffset;
            
            if (this.isValidPosition(newRow, newCol)) {
                const targetPiece = this.board[newRow][newCol];
                if (!targetPiece || this.isWhitePiece(targetPiece) !== this.isWhitePiece(this.board[row][col])) {
                    moves.push({ row: newRow, col: newCol });
                }
            }
        }
    }
    
    // 获取象的有效移动
    getBishopMoves(row, col, moves) {
        const directions = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
        this.getSlidingMoves(row, col, directions, moves);
    }
    
    // 获取后的有效移动
    getQueenMoves(row, col, moves) {
        const directions = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
        this.getSlidingMoves(row, col, directions, moves);
    }
    
    // 获取王的有效移动
    getKingMoves(row, col, moves) {
        const directions = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
        
        for (let [rowOffset, colOffset] of directions) {
            const newRow = row + rowOffset;
            const newCol = col + colOffset;
            
            if (this.isValidPosition(newRow, newCol)) {
                const targetPiece = this.board[newRow][newCol];
                if (!targetPiece || this.isWhitePiece(targetPiece) !== this.isWhitePiece(this.board[row][col])) {
                    moves.push({ row: newRow, col: newCol });
                }
            }
        }
        
        // 王车易位
        this.addCastlingMoves(row, col, moves);
    }
    
    // 获取滑动移动（车、象、后）
    getSlidingMoves(row, col, directions, moves) {
        for (let [rowDir, colDir] of directions) {
            let newRow = row + rowDir;
            let newCol = col + colDir;
            
            while (this.isValidPosition(newRow, newCol)) {
                const targetPiece = this.board[newRow][newCol];
                
                if (!targetPiece) {
                    moves.push({ row: newRow, col: newCol });
                } else {
                    if (this.isWhitePiece(targetPiece) !== this.isWhitePiece(this.board[row][col])) {
                        moves.push({ row: newRow, col: newCol });
                    }
                    break;
                }
                
                newRow += rowDir;
                newCol += colDir;
            }
        }
    }
    
    // 添加王车易位移动
    addCastlingMoves(row, col, moves) {
        const piece = this.board[row][col];
        const isWhite = this.isWhitePiece(piece);
        const backRank = isWhite ? 7 : 0;
        
        if (row === backRank && col === 4) {
            // 短易位
            if (this.canCastle(row, col, 7, isWhite)) {
                moves.push({ row: row, col: 6 });
            }
            // 长易位
            if (this.canCastle(row, col, 0, isWhite)) {
                moves.push({ row: row, col: 2 });
            }
        }
    }
    
    // 检查是否可以王车易位
    canCastle(row, col, rookCol, isWhite) {
        const rook = isWhite ? '♖' : '♜';
        if (this.board[row][rookCol] !== rook) return false;
        
        // 检查王和车之间是否有其他棋子
        const startCol = Math.min(col, rookCol);
        const endCol = Math.max(col, rookCol);
        
        for (let c = startCol + 1; c < endCol; c++) {
            if (this.board[row][c]) return false;
        }
        
        // 检查王是否被将军
        if (this.isKingInCheck(isWhite ? 'white' : 'black')) return false;
        
        return true;
    }
    
    // 检查位置是否有效
    isValidPosition(row, col) {
        return row >= 0 && row < 8 && col >= 0 && col < 8;
    }
    
    // 检查是否为白方棋子
    isWhitePiece(piece) {
        const whitePieces = ['♔', '♕', '♖', '♗', '♘', '♙'];
        return whitePieces.includes(piece);
    }
    
    // 检查移动是否有效
    isValidMove(fromRow, fromCol, toRow, toCol) {
        return this.validMoves.some(move => move.row === toRow && move.col === toCol);
    }
    
    // 新游戏
    newGame() {
        this.initializeBoard();
        this.currentPlayer = 'white';
        this.selectedPiece = null;
        this.validMoves = [];
        this.moveHistory = [];
        this.gameOver = false;
        this.inCheck = false;
        this.checkmate = false;
        this.clearHighlights();
        this.updateDisplay();
        this.updateMoveHistory();
    }
    
    // 重置游戏
    resetGame() {
        this.newGame();
    }
    
    // 撤销移动
    undoMove() {
        if (this.moveHistory.length === 0) return;
        
        const lastMove = this.moveHistory.pop();
        
        // 恢复棋子位置
        this.board[lastMove.from.row][lastMove.from.col] = lastMove.piece;
        this.board[lastMove.to.row][lastMove.to.col] = lastMove.captured;
        
        // 切换回上一个玩家
        this.currentPlayer = lastMove.player;
        
        // 重新检查游戏状态
        this.checkGameState();
        
        // 更新显示
        this.renderBoard();
        this.updateDisplay();
        this.updateMoveHistory();
    }
    
    // 更新显示
    updateDisplay() {
        const turnIndicator = document.getElementById('current-turn');
        const statusMessage = document.getElementById('status-message');
        
        turnIndicator.textContent = `轮到: ${this.currentPlayer === 'white' ? '白方' : '黑方'}`;
        
        if (this.checkmate) {
            statusMessage.textContent = `游戏结束！${this.currentPlayer === 'white' ? '黑方' : '白方'}获胜！`;
            statusMessage.style.background = 'linear-gradient(45deg, #ff6b6b, #ee5a24)';
        } else if (this.inCheck) {
            statusMessage.textContent = `${this.currentPlayer === 'white' ? '白方' : '黑方'}被将军！`;
            statusMessage.style.background = 'linear-gradient(45deg, #ff9ff3, #f368e0)';
        } else {
            statusMessage.textContent = `游戏进行中...${this.currentPlayer === 'white' ? '白方' : '黑方'}回合`;
            statusMessage.style.background = 'linear-gradient(45deg, #a8edea, #fed6e3)';
        }
    }
    
    // 更新移动历史
    updateMoveHistory() {
        const movesList = document.getElementById('moves-list');
        movesList.innerHTML = '';
        
        this.moveHistory.forEach((move, index) => {
            const moveEntry = document.createElement('div');
            moveEntry.className = 'move-entry';
            moveEntry.textContent = `${index + 1}. ${move.player === 'white' ? '白' : '黑'} ${this.getPieceName(move.piece)} ${String.fromCharCode(97 + move.from.col)}${8 - move.from.row} → ${String.fromCharCode(97 + move.to.col)}${8 - move.to.row}`;
            movesList.appendChild(moveEntry);
        });
    }
    
    // 获取棋子名称
    getPieceName(piece) {
        const pieceNames = {
            '♔': '王', '♕': '后', '♖': '车', '♗': '象', '♘': '马', '♙': '兵',
            '♚': '王', '♛': '后', '♜': '车', '♝': '象', '♞': '马', '♟': '兵'
        };
        return pieceNames[piece] || piece;
    }
}

// 当页面加载完成后初始化游戏
document.addEventListener('DOMContentLoaded', () => {
    new ChessGame();
}); 