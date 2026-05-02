/**
 * 游戏类
 * 实现斗地主游戏的核心逻辑
 */
class Game {
    /**
     * 构造函数
     */
    constructor() {
        this.players = [];
        this.deck = new CardCollection();
        this.bottomCards = [];
        this.landlordIndex = -1;
        this.currentPlayerIndex = -1;
        this.lastValidPattern = null;
        this.lastPatternPlayerIndex = -1;
        this.passCount = 0;
        this.isGameOver = false;
        this.isLandlordRevealed = false;
        this.gamePhase = 'idle'; // idle, dealing, bidding, revealing, playing, ended
        this.callLandlordIndex = 0;
    }

    /**
     * 初始化游戏
     */
    init() {
        // 创建玩家
        this.players = [
            new Player('我', 0, false),
            new Player('农民', 1, true),
            new Player('农民', 2, true)
        ];

        // 创建一副扑克牌
        this._createDeck();

        // 重置游戏状态
        this.reset();
    }

    /**
     * 重置游戏状态
     */
    reset() {
        this.deck.clear();
        this.bottomCards = [];
        this.landlordIndex = -1;
        this.currentPlayerIndex = -1;
        this.lastValidPattern = null;
        this.lastPatternPlayerIndex = -1;
        this.passCount = 0;
        this.isGameOver = false;
        this.isLandlordRevealed = false;
        this.gamePhase = 'idle';
        this.callLandlordIndex = 0;

        this.players.forEach(player => player.reset());
    }

    /**
     * 创建一副扑克牌
     * @private
     */
    _createDeck() {
        const suits = ['spade', 'heart', 'diamond', 'club'];
        const values = ['3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A', '2'];

        // 创建普通牌
        suits.forEach(suit => {
            values.forEach(value => {
                this.deck.add(new Card(suit, value));
            });
        });

        // 创建大小王
        this.deck.add(new Card('joker', 'small_joker'));
        this.deck.add(new Card('joker', 'big_joker'));
    }

    /**
     * 开始游戏
     */
    start() {
        this.reset();
        this._createDeck();
        this.gamePhase = 'dealing';
        
        // 洗牌
        this.deck.shuffle();
        
        // 发牌
        this._dealCards();
        
        // 进入抢地主阶段
        this.gamePhase = 'bidding';
        this.callLandlordIndex = Math.floor(Math.random() * 3);
        
        return this.callLandlordIndex;
    }

    /**
     * 发牌
     * @private
     */
    _dealCards() {
        // 每人发17张牌
        for (let i = 0; i < 17; i++) {
            this.players.forEach(player => {
                if (this.deck.size() > 3) {
                    player.addHandCard(this.deck.drawTop());
                }
            });
        }
        
        // 剩余3张为底牌
        while (this.deck.size() > 0) {
            this.bottomCards.push(this.deck.drawTop());
        }
        
        // 排序手牌并设置黄金牌
        this.players.forEach(player => {
            player.sortHandCards();
            player.setGoldenCards(2);
        });
    }

    /**
     * 叫地主
     * @param {number} playerIndex - 玩家索引
     * @param {boolean} wantsToCall - 是否叫地主
     * @returns {Object} 结果 {landlordDecided: boolean, nextPlayer: number|null}
     */
    callLandlord(playerIndex, wantsToCall) {
        if (this.gamePhase !== 'bidding') {
            return { landlordDecided: false, nextPlayer: null };
        }

        if (wantsToCall) {
            // 该玩家叫地主
            this._setLandlord(playerIndex);
            return { landlordDecided: true, nextPlayer: null };
        } else {
            // 不叫，下一个玩家
            const nextPlayer = (playerIndex + 1) % 3;
            
            // 如果所有人都不叫，重新开始
            let allPassed = true;
            for (let i = 0; i < 3; i++) {
                if (i !== playerIndex && i === this.callLandlordIndex) {
                    allPassed = false;
                    break;
                }
            }
            
            if (nextPlayer === this.callLandlordIndex) {
                // 所有人都不叫，随机选一个
                const randomLandlord = Math.floor(Math.random() * 3);
                this._setLandlord(randomLandlord);
                return { landlordDecided: true, nextPlayer: null, forced: true };
            }
            
            return { landlordDecided: false, nextPlayer: nextPlayer };
        }
    }

    /**
     * 设置地主
     * @private
     * @param {number} playerIndex - 玩家索引
     */
    _setLandlord(playerIndex) {
        this.landlordIndex = playerIndex;
        const landlord = this.players[playerIndex];
        
        // 设置为地主
        landlord.setAsLandlord();
        
        // 获得底牌
        landlord.addHandCards(this.bottomCards);
        landlord.sortHandCards();
        
        // 地主先出牌
        this.currentPlayerIndex = playerIndex;
        this.players[playerIndex].setCurrentTurn(true);
        
        this.gamePhase = 'revealing';
    }

    /**
     * 地主选择是否明牌
     * @param {boolean} reveal - 是否明牌
     */
    revealCards(reveal) {
        if (this.gamePhase !== 'revealing') return;
        
        this.isLandlordRevealed = reveal;
        this.gamePhase = 'playing';
    }

    /**
     * 出牌
     * @param {number} playerIndex - 玩家索引
     * @param {Array<Card>} cards - 要出的牌
     * @returns {Object} 结果 {success: boolean, pattern: CardPattern|null, message: string}
     */
    playCards(playerIndex, cards) {
        if (this.gamePhase !== 'playing' || this.isGameOver) {
            return { success: false, pattern: null, message: '游戏未在进行中' };
        }

        if (playerIndex !== this.currentPlayerIndex) {
            return { success: false, pattern: null, message: '不是你的回合' };
        }

        const player = this.players[playerIndex];
        
        // 验证牌是否在玩家手中
        const playerCards = player.handCards.getCards();
        for (const card of cards) {
            const found = playerCards.find(c => c.getUniqueId() === card.getUniqueId());
            if (!found) {
                return { success: false, pattern: null, message: '牌不在手中' };
            }
        }

        // 判断牌型
        const pattern = this._recognizePattern(cards);
        if (!pattern) {
            return { success: false, pattern: null, message: '无效的牌型' };
        }

        // 判断是否能跟上家的牌
        if (this.lastValidPattern && this.lastPatternPlayerIndex !== playerIndex) {
            if (!pattern.isGreaterThan(this.lastValidPattern)) {
                return { success: false, pattern: null, message: '牌型不够大' };
            }
        }

        // 出牌成功
        player.removeHandCards(cards);
        player.setLastPlayedCards(cards);
        player.setPassed(false);
        
        // 更新有效牌型
        this.lastValidPattern = pattern;
        this.lastPatternPlayerIndex = playerIndex;
        this.passCount = 0;

        // 计算得分
        this._calculatePlayScore(player, pattern);

        // 检查是否出完牌
        if (player.hasNoCards()) {
            this._endGame(playerIndex);
            return { success: true, pattern: pattern, message: '游戏结束', gameOver: true };
        }

        // 轮到下一个玩家
        this._nextPlayer();
        
        return { success: true, pattern: pattern, message: '出牌成功' };
    }

    /**
     * 不出（跳过）
     * @param {number} playerIndex - 玩家索引
     * @returns {Object} 结果 {success: boolean, message: string, drawnCard: Card|null}
     */
    pass(playerIndex) {
        if (this.gamePhase !== 'playing' || this.isGameOver) {
            return { success: false, message: '游戏未在进行中' };
        }

        if (playerIndex !== this.currentPlayerIndex) {
            return { success: false, message: '不是你的回合' };
        }

        // 如果是第一个出牌，不能跳过
        if (!this.lastValidPattern || this.lastPatternPlayerIndex === playerIndex) {
            return { success: false, message: '必须出牌' };
        }

        const player = this.players[playerIndex];
        player.setPassed(true);
        player.setLastPlayedCards(null);
        
        // 从上家抽取一张牌
        const previousPlayerIndex = (playerIndex + 2) % 3; // 上家索引
        const previousPlayer = this.players[previousPlayerIndex];
        const drawnCard = player.drawCardFromPlayer(previousPlayer);
        
        if (drawnCard) {
            player.sortHandCards();
        }

        this.passCount++;

        // 如果连续两人跳过，重置有效牌型
        if (this.passCount >= 2) {
            this.lastValidPattern = null;
            this.lastPatternPlayerIndex = -1;
            this.passCount = 0;
        }

        // 轮到下一个玩家
        this._nextPlayer();
        
        return { success: true, message: '跳过成功', drawnCard: drawnCard };
    }

    /**
     * 转到下一个玩家
     * @private
     */
    _nextPlayer() {
        const currentPlayer = this.players[this.currentPlayerIndex];
        currentPlayer.setCurrentTurn(false);
        
        this.currentPlayerIndex = (this.currentPlayerIndex + 1) % 3;
        
        const nextPlayer = this.players[this.currentPlayerIndex];
        nextPlayer.setCurrentTurn(true);
    }

    /**
     * 识别牌型
     * @private
     * @param {Array<Card>} cards - 牌数组
     * @returns {CardPattern|null} 牌型或null
     */
    _recognizePattern(cards) {
        if (!cards || cards.length === 0) return null;

        const cardCollection = new CardCollection(cards);
        const counts = cardCollection.countByRank();
        const sortedCards = [...cards].sort((a, b) => a.compareTo(b));
        
        // 王炸
        if (cards.length === 2) {
            const hasSmallJoker = cards.some(c => c.value === 'small_joker');
            const hasBigJoker = cards.some(c => c.value === 'big_joker');
            if (hasSmallJoker && hasBigJoker) {
                return new CardPattern(CardPattern.TYPES.ROCKET, cards, 17);
            }
        }

        // 炸弹
        if (cards.length === 4) {
            const ranks = Object.keys(counts);
            if (ranks.length === 1 && counts[ranks[0]] === 4) {
                return new CardPattern(CardPattern.TYPES.BOMB, cards, parseInt(ranks[0]));
            }
        }

        // 单张
        if (cards.length === 1) {
            return new CardPattern(CardPattern.TYPES.SINGLE, cards, cards[0].rank);
        }

        // 对子
        if (cards.length === 2) {
            const ranks = Object.keys(counts);
            if (ranks.length === 1 && counts[ranks[0]] === 2) {
                return new CardPattern(CardPattern.TYPES.PAIR, cards, parseInt(ranks[0]));
            }
        }

        // 三张
        if (cards.length === 3) {
            const ranks = Object.keys(counts);
            if (ranks.length === 1 && counts[ranks[0]] === 3) {
                return new CardPattern(CardPattern.TYPES.TRIPLE, cards, parseInt(ranks[0]));
            }
        }

        // 三带一
        if (cards.length === 4) {
            const tripleRank = this._findRankWithCount(counts, 3);
            if (tripleRank !== null) {
                return new CardPattern(CardPattern.TYPES.TRIPLE_WITH_ONE, cards, tripleRank);
            }
        }

        // 三带二
        if (cards.length === 5) {
            const tripleRank = this._findRankWithCount(counts, 3);
            const pairRank = this._findRankWithCount(counts, 2);
            if (tripleRank !== null && pairRank !== null) {
                return new CardPattern(CardPattern.TYPES.TRIPLE_WITH_TWO, cards, tripleRank);
            }
        }

        // 顺子（至少5张单张，连续的点数，不包含2和大小王）
        if (cards.length >= 5) {
            const isStraight = this._isStraight(sortedCards, 1);
            if (isStraight) {
                const endRank = sortedCards[sortedCards.length - 1].rank;
                return new CardPattern(CardPattern.TYPES.STRAIGHT, cards, endRank);
            }
        }

        // 连对（至少3对，连续的点数，不包含2和大小王）
        if (cards.length >= 6 && cards.length % 2 === 0) {
            const isDoubleStraight = this._isStraight(sortedCards, 2);
            if (isDoubleStraight) {
                const endRank = sortedCards[sortedCards.length - 1].rank;
                return new CardPattern(CardPattern.TYPES.DOUBLE_STRAIGHT, cards, endRank);
            }
        }

        // 飞机不带（至少2个三张，连续的点数，不包含2和大小王）
        if (cards.length >= 6 && cards.length % 3 === 0) {
            const isTripleStraight = this._isStraight(sortedCards, 3);
            if (isTripleStraight) {
                const endRank = sortedCards[sortedCards.length - 1].rank;
                return new CardPattern(CardPattern.TYPES.TRIPLE_STRAIGHT, cards, endRank);
            }
        }

        // 飞机带单张
        if (cards.length >= 8) {
            const tripleCount = Math.floor(cards.length / 4);
            if (tripleCount >= 2 && cards.length === tripleCount * 4) {
                const tripleCards = this._extractCardsByCount(sortedCards, 3);
                if (tripleCards.length === tripleCount * 3) {
                    const isTripleStraight = this._isStraight(tripleCards, 3);
                    if (isTripleStraight) {
                        const endRank = tripleCards[tripleCards.length - 1].rank;
                        return new CardPattern(CardPattern.TYPES.TRIPLE_STRAIGHT_WITH_SINGLES, cards, endRank);
                    }
                }
            }
        }

        // 飞机带对子
        if (cards.length >= 10) {
            const tripleCount = Math.floor(cards.length / 5);
            if (tripleCount >= 2 && cards.length === tripleCount * 5) {
                const tripleCards = this._extractCardsByCount(sortedCards, 3);
                const pairCards = this._extractCardsByCount(sortedCards, 2);
                if (tripleCards.length === tripleCount * 3 && pairCards.length === tripleCount * 2) {
                    const isTripleStraight = this._isStraight(tripleCards, 3);
                    if (isTripleStraight) {
                        const endRank = tripleCards[tripleCards.length - 1].rank;
                        return new CardPattern(CardPattern.TYPES.TRIPLE_STRAIGHT_WITH_PAIRS, cards, endRank);
                    }
                }
            }
        }

        // 四带二
        if (cards.length === 6) {
            const fourRank = this._findRankWithCount(counts, 4);
            if (fourRank !== null) {
                return new CardPattern(CardPattern.TYPES.FOUR_WITH_TWO, cards, fourRank);
            }
        }

        // 四带两对
        if (cards.length === 8) {
            const fourRank = this._findRankWithCount(counts, 4);
            const pairRanks = this._findAllRanksWithCount(counts, 2);
            if (fourRank !== null && pairRanks.length >= 2) {
                return new CardPattern(CardPattern.TYPES.FOUR_WITH_PAIRS, cards, fourRank);
            }
        }

        return null;
    }

    /**
     * 查找具有指定数量的点数
     * @private
     * @param {Object} counts - 点数计数
     * @param {number} count - 数量
     * @returns {number|null} 点数或null
     */
    _findRankWithCount(counts, count) {
        for (const rank in counts) {
            if (counts[rank] === count) {
                return parseInt(rank);
            }
        }
        return null;
    }

    /**
     * 查找所有具有指定数量的点数
     * @private
     * @param {Object} counts - 点数计数
     * @param {number} count - 数量
     * @returns {Array<number>} 点数数组
     */
    _findAllRanksWithCount(counts, count) {
        const ranks = [];
        for (const rank in counts) {
            if (counts[rank] === count) {
                ranks.push(parseInt(rank));
            }
        }
        return ranks;
    }

    /**
     * 检查是否为顺子
     * @private
     * @param {Array<Card>} sortedCards - 排序后的牌
     * @param {number} eachCount - 每个点数的数量
     * @returns {boolean} 是否为顺子
     */
    _isStraight(sortedCards, eachCount) {
        if (sortedCards.length % eachCount !== 0) return false;
        
        const uniqueRanks = [];
        const rankCounts = {};
        
        sortedCards.forEach(card => {
            if (!rankCounts[card.rank]) {
                rankCounts[card.rank] = 0;
                uniqueRanks.push(card.rank);
            }
            rankCounts[card.rank]++;
        });
        
        // 检查每个点数的数量
        for (const rank in rankCounts) {
            if (rankCounts[rank] !== eachCount) return false;
        }
        
        // 检查是否包含2或大小王
        const invalidRanks = [15, 16, 17]; // 2, 小王, 大王
        for (const rank of uniqueRanks) {
            if (invalidRanks.includes(rank)) return false;
        }
        
        // 检查是否连续
        uniqueRanks.sort((a, b) => a - b);
        for (let i = 1; i < uniqueRanks.length; i++) {
            if (uniqueRanks[i] !== uniqueRanks[i - 1] + 1) return false;
        }
        
        return true;
    }

    /**
     * 提取具有指定数量的牌
     * @private
     * @param {Array<Card>} sortedCards - 排序后的牌
     * @param {number} count - 数量
     * @returns {Array<Card>} 提取的牌
     */
    _extractCardsByCount(sortedCards, count) {
        const counts = {};
        sortedCards.forEach(card => {
            counts[card.rank] = (counts[card.rank] || 0) + 1;
        });
        
        const targetRanks = [];
        for (const rank in counts) {
            if (counts[rank] === count) {
                targetRanks.push(parseInt(rank));
            }
        }
        
        const result = [];
        sortedCards.forEach(card => {
            if (targetRanks.includes(card.rank)) {
                result.push(card);
            }
        });
        
        return result;
    }

    /**
     * 计算出牌得分
     * @private
     * @param {Player} player - 玩家
     * @param {CardPattern} pattern - 牌型
     */
    _calculatePlayScore(player, pattern) {
        const cardCount = pattern.cards.length;
        
        // 基础得分：每张牌+1分
        let points = cardCount;
        
        // 特殊牌型加分
        switch (pattern.type) {
            case CardPattern.TYPES.BOMB:
                points += 3;
                points *= 2;
                break;
            case CardPattern.TYPES.TRIPLE_STRAIGHT:
            case CardPattern.TYPES.TRIPLE_STRAIGHT_WITH_SINGLES:
            case CardPattern.TYPES.TRIPLE_STRAIGHT_WITH_PAIRS:
                // 飞机
                points += 3;
                points *= 2;
                break;
            case CardPattern.TYPES.ROCKET:
                points += 5;
                points *= 4;
                break;
        }
        
        player.addScore(points);
    }

    /**
     * 游戏结束
     * @private
     * @param {number} winnerIndex - 获胜玩家索引
     */
    _endGame(winnerIndex) {
        this.isGameOver = true;
        this.gamePhase = 'ended';
        
        const winner = this.players[winnerIndex];
        const winnerIsLandlord = winner.isLandlord();
        
        // 获胜阵营+10分
        this.players.forEach(player => {
            if (winnerIsLandlord) {
                if (player.isLandlord()) {
                    player.addScore(10);
                }
            } else {
                if (!player.isLandlord()) {
                    player.addScore(10);
                }
            }
        });
        
        // 如果地主明牌，地主得分*4
        if (this.isLandlordRevealed) {
            const landlord = this.players.find(p => p.isLandlord());
            if (landlord) {
                landlord.multiplyScore(4);
            }
        }
    }

    /**
     * 获取游戏结果
     * @returns {Object} 游戏结果
     */
    getGameResult() {
        if (this.gamePhase !== 'ended') {
            return null;
        }
        
        // 找出获胜阵营
        let winnerName = '';
        let winningTeam = [];
        
        const landlord = this.players.find(p => p.isLandlord());
        const farmers = this.players.filter(p => !p.isLandlord());
        
        // 判断谁先出完牌
        const winner = this.players.find(p => p.hasNoCards());
        
        if (winner) {
            if (winner.isLandlord()) {
                winnerName = '地主';
                winningTeam = [landlord];
            } else {
                winnerName = '农民';
                winningTeam = farmers;
            }
        }
        
        // 按得分排序
        const sortedPlayers = [...this.players].sort((a, b) => b.score - a.score);
        
        // MVP是得分最高的
        const mvp = sortedPlayers[0];
        
        return {
            winnerName,
            winningTeam,
            mvp,
            sortedPlayers,
            isLandlordRevealed: this.isLandlordRevealed
        };
    }

    /**
     * 提示玩家可以出的牌
     * @param {number} playerIndex - 玩家索引
     * @returns {Array<Card>} 提示的牌或null
     */
    hint(playerIndex) {
        const player = this.players[playerIndex];
        
        // 使用AI的决策逻辑来提示
        let lastPattern = this.lastValidPattern;
        
        // 如果上一个牌型是自己出的，或者没有上一个牌型，则自由出牌
        if (!lastPattern || this.lastPatternPlayerIndex === playerIndex) {
            lastPattern = null;
        }
        
        const decision = player.makeDecision(lastPattern, this);
        
        if (decision.action === 'play' && decision.cards) {
            return decision.cards;
        }
        
        return null;
    }
}