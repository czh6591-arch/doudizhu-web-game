/**
 * 玩家类
 * 表示斗地主游戏中的玩家，包含手牌、身份、得分等信息
 */
class Player {
    /**
     * 构造函数
     * @param {string} name - 玩家名称
     * @param {number} position - 玩家位置 (0: 自己, 1: 左边, 2: 上边)
     * @param {boolean} isAI - 是否为AI玩家
     */
    constructor(name, position, isAI = true) {
        this.name = name;
        this.position = position;
        this.isAI = isAI;
        this.handCards = new CardCollection();
        this.role = 'farmer'; // 'farmer' 或 'landlord'
        this.score = 0;
        this.cardsPlayedThisRound = new CardCollection();
        this.lastPlayedCards = null;
        this.isCurrentTurn = false;
        this.hasPassed = false;
    }

    /**
     * 重置玩家状态
     */
    reset() {
        this.handCards.clear();
        this.role = 'farmer';
        this.score = 0;
        this.cardsPlayedThisRound.clear();
        this.lastPlayedCards = null;
        this.isCurrentTurn = false;
        this.hasPassed = false;
    }

    /**
     * 设置为地主
     */
    setAsLandlord() {
        this.role = 'landlord';
    }

    /**
     * 判断是否为地主
     * @returns {boolean} 是否为地主
     */
    isLandlord() {
        return this.role === 'landlord';
    }

    /**
     * 添加手牌
     * @param {Card} card - 要添加的牌
     */
    addHandCard(card) {
        this.handCards.add(card);
    }

    /**
     * 添加多张手牌
     * @param {Array<Card>} cards - 要添加的牌数组
     */
    addHandCards(cards) {
        this.handCards.addAll(cards);
    }

    /**
     * 移除手牌
     * @param {Card} card - 要移除的牌
     * @returns {boolean} 是否成功移除
     */
    removeHandCard(card) {
        return this.handCards.remove(card);
    }

    /**
     * 移除多张手牌
     * @param {Array<Card>} cards - 要移除的牌数组
     */
    removeHandCards(cards) {
        this.handCards.removeAll(cards);
    }

    /**
     * 获取手牌数量
     * @returns {number} 手牌数量
     */
    getHandCardCount() {
        return this.handCards.size();
    }

    /**
     * 判断是否已出完所有牌
     * @returns {boolean} 是否已出完
     */
    hasNoCards() {
        return this.handCards.isEmpty();
    }

    /**
     * 排序手牌
     */
    sortHandCards() {
        this.handCards.sortByRankDescending();
    }

    /**
     * 设置为黄金牌
     * @param {number} count - 黄金牌数量
     */
    setGoldenCards(count = 2) {
        const cards = this.handCards.getCards();
        const indices = [];
        
        // 随机选择count张牌作为黄金牌
        while (indices.length < count && indices.length < cards.length) {
            const randomIndex = Math.floor(Math.random() * cards.length);
            if (!indices.includes(randomIndex)) {
                indices.push(randomIndex);
            }
        }
        
        indices.forEach(index => {
            cards[index].setGolden();
        });
    }

    /**
     * 从另一个玩家随机抽取一张牌
     * @param {Player} otherPlayer - 要抽取的玩家
     * @returns {Card|null} 抽取的牌或null
     */
    drawCardFromPlayer(otherPlayer) {
        if (otherPlayer.handCards.isEmpty()) {
            return null;
        }
        
        const drawnCard = otherPlayer.handCards.drawRandom();
        if (drawnCard) {
            this.handCards.add(drawnCard);
            return drawnCard;
        }
        return null;
    }

    /**
     * 增加得分
     * @param {number} points - 要增加的分数
     */
    addScore(points) {
        this.score += points;
    }

    /**
     * 乘以得分
     * @param {number} multiplier - 乘数
     */
    multiplyScore(multiplier) {
        this.score *= multiplier;
    }

    /**
     * 设置当前回合状态
     * @param {boolean} isTurn - 是否为当前回合
     */
    setCurrentTurn(isTurn) {
        this.isCurrentTurn = isTurn;
    }

    /**
     * 设置已跳过状态
     * @param {boolean} passed - 是否已跳过
     */
    setPassed(passed) {
        this.hasPassed = passed;
    }

    /**
     * 记录本轮已出的牌
     * @param {Array<Card>} cards - 已出的牌
     */
    setLastPlayedCards(cards) {
        this.lastPlayedCards = cards ? [...cards] : null;
        if (cards) {
            this.cardsPlayedThisRound.addAll(cards);
        }
    }

    /**
     * AI玩家决策：选择要出的牌
     * @param {CardPattern} lastPattern - 上一个有效牌型
     * @param {Game} game - 游戏对象
     * @returns {Object} 决策结果 {action: 'play'|'pass', cards: Array<Card>|null}
     */
    makeDecision(lastPattern, game) {
        // 如果没有上一个牌型，或上一个牌型是自己出的，可以自由出牌
        if (!lastPattern || lastPattern.player === this) {
            return this._findBestPlay();
        }
        
        // 需要跟上家的牌
        const possiblePlays = this._findPossiblePlays(lastPattern);
        
        if (possiblePlays.length > 0) {
            // 选择最小的能跟上的牌
            possiblePlays.sort((a, b) => a.mainRank - b.mainRank);
            
            // 有一定概率选择不出牌（策略性）
            if (Math.random() < 0.2 && lastPattern.type !== CardPattern.TYPES.ROCKET) {
                return { action: 'pass', cards: null };
            }
            
            return { action: 'play', cards: possiblePlays[0].cards };
        }
        
        // 没有能跟上的牌，检查是否有炸弹
        const bombs = this._findBombs();
        if (bombs.length > 0 && lastPattern.type !== CardPattern.TYPES.ROCKET) {
            // 有一定概率出炸弹
            if (Math.random() < 0.3) {
                bombs.sort((a, b) => a.mainRank - b.mainRank);
                return { action: 'play', cards: bombs[0].cards };
            }
        }
        
        // 只能不出
        return { action: 'pass', cards: null };
    }

    /**
     * 查找所有可能的出牌组合（用于自由出牌时）
     * @private
     * @returns {Object} 决策结果
     */
    _findBestPlay() {
        const cards = this.handCards.getCards();
        const patterns = [];
        
        // 查找单张
        patterns.push(...this._findSingles());
        
        // 查找对子
        patterns.push(...this._findPairs());
        
        // 查找三张
        patterns.push(...this._findTriples());
        
        // 查找顺子
        patterns.push(...this._findStraights());
        
        // 查找连对
        patterns.push(...this._findDoubleStraights());
        
        // 查找飞机
        patterns.push(...this._findTripleStraights());
        
        // 查找炸弹
        patterns.push(...this._findBombs());
        
        // 查找王炸
        const rocket = this._findRocket();
        if (rocket) {
            patterns.push(rocket);
        }
        
        if (patterns.length === 0) {
            return { action: 'pass', cards: null };
        }
        
        // 简单AI策略：优先出单张或小牌
        const singlePatterns = patterns.filter(p => p.type === CardPattern.TYPES.SINGLE);
        if (singlePatterns.length > 0) {
            singlePatterns.sort((a, b) => a.mainRank - b.mainRank);
            return { action: 'play', cards: singlePatterns[0].cards };
        }
        
        // 否则出最小的牌型
        patterns.sort((a, b) => {
            const typeOrder = [
                CardPattern.TYPES.SINGLE,
                CardPattern.TYPES.PAIR,
                CardPattern.TYPES.TRIPLE,
                CardPattern.TYPES.STRAIGHT,
                CardPattern.TYPES.DOUBLE_STRAIGHT,
                CardPattern.TYPES.TRIPLE_STRAIGHT,
                CardPattern.TYPES.BOMB,
                CardPattern.TYPES.ROCKET
            ];
            
            const aIndex = typeOrder.indexOf(a.type);
            const bIndex = typeOrder.indexOf(b.type);
            
            if (aIndex !== bIndex) {
                return aIndex - bIndex;
            }
            return a.mainRank - b.mainRank;
        });
        
        return { action: 'play', cards: patterns[0].cards };
    }

    /**
     * 查找所有能跟上指定牌型的组合
     * @private
     * @param {CardPattern} lastPattern - 上一个牌型
     * @returns {Array<CardPattern>} 可能的牌型数组
     */
    _findPossiblePlays(lastPattern) {
        const possiblePlays = [];
        
        switch (lastPattern.type) {
            case CardPattern.TYPES.SINGLE:
                possiblePlays.push(...this._findSingles(lastPattern.mainRank));
                break;
            case CardPattern.TYPES.PAIR:
                possiblePlays.push(...this._findPairs(lastPattern.mainRank));
                break;
            case CardPattern.TYPES.TRIPLE:
                possiblePlays.push(...this._findTriples(lastPattern.mainRank));
                break;
            case CardPattern.TYPES.TRIPLE_WITH_ONE:
                possiblePlays.push(...this._findTriplesWithOne(lastPattern.mainRank));
                break;
            case CardPattern.TYPES.TRIPLE_WITH_TWO:
                possiblePlays.push(...this._findTriplesWithTwo(lastPattern.mainRank));
                break;
            case CardPattern.TYPES.STRAIGHT:
                possiblePlays.push(...this._findStraights(lastPattern.mainRank, lastPattern.cards.length));
                break;
            case CardPattern.TYPES.DOUBLE_STRAIGHT:
                possiblePlays.push(...this._findDoubleStraights(lastPattern.mainRank, lastPattern.cards.length / 2));
                break;
            case CardPattern.TYPES.TRIPLE_STRAIGHT:
                possiblePlays.push(...this._findTripleStraights(lastPattern.mainRank, lastPattern.cards.length / 3));
                break;
            case CardPattern.TYPES.TRIPLE_STRAIGHT_WITH_SINGLES:
                possiblePlays.push(...this._findTripleStraightsWithSingles(lastPattern.mainRank, lastPattern.cards.length));
                break;
            case CardPattern.TYPES.TRIPLE_STRAIGHT_WITH_PAIRS:
                possiblePlays.push(...this._findTripleStraightsWithPairs(lastPattern.mainRank, lastPattern.cards.length));
                break;
            case CardPattern.TYPES.FOUR_WITH_TWO:
                possiblePlays.push(...this._findFourWithTwo(lastPattern.mainRank));
                break;
            case CardPattern.TYPES.FOUR_WITH_PAIRS:
                possiblePlays.push(...this._findFourWithPairs(lastPattern.mainRank));
                break;
            case CardPattern.TYPES.BOMB:
                possiblePlays.push(...this._findBombs(lastPattern.mainRank));
                break;
            case CardPattern.TYPES.ROCKET:
                // 王炸无法被超越
                break;
        }
        
        // 添加炸弹（如果不是炸弹类型且不是王炸）
        if (lastPattern.type !== CardPattern.TYPES.BOMB && lastPattern.type !== CardPattern.TYPES.ROCKET) {
            possiblePlays.push(...this._findBombs());
        }
        
        // 添加王炸
        const rocket = this._findRocket();
        if (rocket && lastPattern.type !== CardPattern.TYPES.ROCKET) {
            possiblePlays.push(rocket);
        }
        
        return possiblePlays;
    }

    /**
     * 查找单张
     * @private
     * @param {number} minRank - 最小等级
     * @returns {Array<CardPattern>} 牌型数组
     */
    _findSingles(minRank = 0) {
        const patterns = [];
        const cards = this.handCards.getCards();
        
        cards.forEach(card => {
            if (card.rank > minRank) {
                patterns.push(new CardPattern(CardPattern.TYPES.SINGLE, [card], card.rank));
            }
        });
        
        return patterns;
    }

    /**
     * 查找对子
     * @private
     * @param {number} minRank - 最小等级
     * @returns {Array<CardPattern>} 牌型数组
     */
    _findPairs(minRank = 0) {
        const patterns = [];
        const counts = this.handCards.countByRank();
        const cards = this.handCards.getCards();
        
        for (const rank in counts) {
            if (counts[rank] >= 2 && parseInt(rank) > minRank) {
                const pairCards = cards.filter(c => c.rank === parseInt(rank)).slice(0, 2);
                patterns.push(new CardPattern(CardPattern.TYPES.PAIR, pairCards, parseInt(rank)));
            }
        }
        
        return patterns;
    }

    /**
     * 查找三张
     * @private
     * @param {number} minRank - 最小等级
     * @returns {Array<CardPattern>} 牌型数组
     */
    _findTriples(minRank = 0) {
        const patterns = [];
        const counts = this.handCards.countByRank();
        const cards = this.handCards.getCards();
        
        for (const rank in counts) {
            if (counts[rank] >= 3 && parseInt(rank) > minRank) {
                const tripleCards = cards.filter(c => c.rank === parseInt(rank)).slice(0, 3);
                patterns.push(new CardPattern(CardPattern.TYPES.TRIPLE, tripleCards, parseInt(rank)));
            }
        }
        
        return patterns;
    }

    /**
     * 查找三带一
     * @private
     * @param {number} minRank - 最小等级
     * @returns {Array<CardPattern>} 牌型数组
     */
    _findTriplesWithOne(minRank = 0) {
        const patterns = [];
        const triples = this._findTriples(minRank);
        const cards = this.handCards.getCards();
        
        triples.forEach(triple => {
            const mainRank = triple.mainRank;
            const otherCards = cards.filter(c => c.rank !== mainRank);
            
            if (otherCards.length >= 1) {
                const extraCard = otherCards[0];
                const allCards = [...triple.cards, extraCard];
                patterns.push(new CardPattern(CardPattern.TYPES.TRIPLE_WITH_ONE, allCards, mainRank));
            }
        });
        
        return patterns;
    }

    /**
     * 查找三带二
     * @private
     * @param {number} minRank - 最小等级
     * @returns {Array<CardPattern>} 牌型数组
     */
    _findTriplesWithTwo(minRank = 0) {
        const patterns = [];
        const triples = this._findTriples(minRank);
        const pairs = this._findPairs();
        
        triples.forEach(triple => {
            const mainRank = triple.mainRank;
            const otherPairs = pairs.filter(p => p.mainRank !== mainRank);
            
            if (otherPairs.length >= 1) {
                const allCards = [...triple.cards, ...otherPairs[0].cards];
                patterns.push(new CardPattern(CardPattern.TYPES.TRIPLE_WITH_TWO, allCards, mainRank));
            }
        });
        
        return patterns;
    }

    /**
     * 查找顺子
     * @private
     * @param {number} minRank - 最小等级
     * @param {number} length - 顺子长度
     * @returns {Array<CardPattern>} 牌型数组
     */
    _findStraights(minRank = 0, length = null) {
        const patterns = [];
        const cards = this.handCards.getCards();
        const counts = this.handCards.countByRank();
        
        // 获取所有可用的点数（排除2和大小王）
        const validRanks = [];
        for (let rank = 3; rank <= 14; rank++) { // 3到A
            if (counts[rank] >= 1) {
                validRanks.push(rank);
            }
        }
        validRanks.sort((a, b) => a - b);
        
        // 查找连续的序列
        for (let i = 0; i < validRanks.length; i++) {
            let currentRank = validRanks[i];
            let sequence = [currentRank];
            
            for (let j = i + 1; j < validRanks.length; j++) {
                if (validRanks[j] === currentRank + 1) {
                    currentRank = validRanks[j];
                    sequence.push(currentRank);
                } else if (validRanks[j] > currentRank + 1) {
                    break;
                }
            }
            
            // 顺子至少5张
            if (sequence.length >= 5) {
                // 生成所有可能的顺子长度
                for (let len = 5; len <= sequence.length; len++) {
                    if (length && len !== length) continue;
                    
                    for (let start = 0; start <= sequence.length - len; start++) {
                        const subSequence = sequence.slice(start, start + len);
                        const endRank = subSequence[subSequence.length - 1];
                        
                        if (endRank > minRank) {
                            const straightCards = [];
                            subSequence.forEach(rank => {
                                const card = cards.find(c => c.rank === rank);
                                if (card) straightCards.push(card);
                            });
                            
                            patterns.push(new CardPattern(CardPattern.TYPES.STRAIGHT, straightCards, endRank));
                        }
                    }
                }
            }
        }
        
        return patterns;
    }

    /**
     * 查找连对
     * @private
     * @param {number} minRank - 最小等级
     * @param {number} pairCount - 连对数量
     * @returns {Array<CardPattern>} 牌型数组
     */
    _findDoubleStraights(minRank = 0, pairCount = null) {
        const patterns = [];
        const counts = this.handCards.countByRank();
        const cards = this.handCards.getCards();
        
        // 获取所有有对子的点数（排除2和大小王）
        const validRanks = [];
        for (let rank = 3; rank <= 14; rank++) {
            if (counts[rank] >= 2) {
                validRanks.push(rank);
            }
        }
        validRanks.sort((a, b) => a - b);
        
        // 查找连续的序列
        for (let i = 0; i < validRanks.length; i++) {
            let currentRank = validRanks[i];
            let sequence = [currentRank];
            
            for (let j = i + 1; j < validRanks.length; j++) {
                if (validRanks[j] === currentRank + 1) {
                    currentRank = validRanks[j];
                    sequence.push(currentRank);
                } else if (validRanks[j] > currentRank + 1) {
                    break;
                }
            }
            
            // 连对至少3对
            if (sequence.length >= 3) {
                // 生成所有可能的连对长度
                for (let len = 3; len <= sequence.length; len++) {
                    if (pairCount && len !== pairCount) continue;
                    
                    for (let start = 0; start <= sequence.length - len; start++) {
                        const subSequence = sequence.slice(start, start + len);
                        const endRank = subSequence[subSequence.length - 1];
                        
                        if (endRank > minRank) {
                            const straightCards = [];
                            subSequence.forEach(rank => {
                                const pairCards = cards.filter(c => c.rank === rank).slice(0, 2);
                                straightCards.push(...pairCards);
                            });
                            
                            patterns.push(new CardPattern(CardPattern.TYPES.DOUBLE_STRAIGHT, straightCards, endRank));
                        }
                    }
                }
            }
        }
        
        return patterns;
    }

    /**
     * 查找飞机（三张连顺）
     * @private
     * @param {number} minRank - 最小等级
     * @param {number} tripleCount - 三张数量
     * @returns {Array<CardPattern>} 牌型数组
     */
    _findTripleStraights(minRank = 0, tripleCount = null) {
        const patterns = [];
        const counts = this.handCards.countByRank();
        const cards = this.handCards.getCards();
        
        // 获取所有有三张的点数（排除2和大小王）
        const validRanks = [];
        for (let rank = 3; rank <= 14; rank++) {
            if (counts[rank] >= 3) {
                validRanks.push(rank);
            }
        }
        validRanks.sort((a, b) => a - b);
        
        // 查找连续的序列
        for (let i = 0; i < validRanks.length; i++) {
            let currentRank = validRanks[i];
            let sequence = [currentRank];
            
            for (let j = i + 1; j < validRanks.length; j++) {
                if (validRanks[j] === currentRank + 1) {
                    currentRank = validRanks[j];
                    sequence.push(currentRank);
                } else if (validRanks[j] > currentRank + 1) {
                    break;
                }
            }
            
            // 飞机至少2个三张
            if (sequence.length >= 2) {
                // 生成所有可能的飞机长度
                for (let len = 2; len <= sequence.length; len++) {
                    if (tripleCount && len !== tripleCount) continue;
                    
                    for (let start = 0; start <= sequence.length - len; start++) {
                        const subSequence = sequence.slice(start, start + len);
                        const endRank = subSequence[subSequence.length - 1];
                        
                        if (endRank > minRank) {
                            const straightCards = [];
                            subSequence.forEach(rank => {
                                const tripleCards = cards.filter(c => c.rank === rank).slice(0, 3);
                                straightCards.push(...tripleCards);
                            });
                            
                            patterns.push(new CardPattern(CardPattern.TYPES.TRIPLE_STRAIGHT, straightCards, endRank));
                        }
                    }
                }
            }
        }
        
        return patterns;
    }

    /**
     * 查找飞机带单张
     * @private
     * @param {number} minRank - 最小等级
     * @param {number} totalLength - 总牌数
     * @returns {Array<CardPattern>} 牌型数组
     */
    _findTripleStraightsWithSingles(minRank = 0, totalLength = null) {
        const patterns = [];
        const planes = this._findTripleStraights(minRank);
        const cards = this.handCards.getCards();
        
        planes.forEach(plane => {
            const tripleCount = plane.cards.length / 3;
            const expectedLength = tripleCount * 4; // 每个三张带一张
            
            if (totalLength && expectedLength !== totalLength) return;
            
            const usedRanks = [];
            plane.cards.forEach(c => {
                if (!usedRanks.includes(c.rank)) {
                    usedRanks.push(c.rank);
                }
            });
            
            const otherCards = cards.filter(c => !usedRanks.includes(c.rank));
            
            if (otherCards.length >= tripleCount) {
                const extraCards = otherCards.slice(0, tripleCount);
                const allCards = [...plane.cards, ...extraCards];
                patterns.push(new CardPattern(CardPattern.TYPES.TRIPLE_STRAIGHT_WITH_SINGLES, allCards, plane.mainRank));
            }
        });
        
        return patterns;
    }

    /**
     * 查找飞机带对子
     * @private
     * @param {number} minRank - 最小等级
     * @param {number} totalLength - 总牌数
     * @returns {Array<CardPattern>} 牌型数组
     */
    _findTripleStraightsWithPairs(minRank = 0, totalLength = null) {
        const patterns = [];
        const planes = this._findTripleStraights(minRank);
        const pairs = this._findPairs();
        const cards = this.handCards.getCards();
        
        planes.forEach(plane => {
            const tripleCount = plane.cards.length / 3;
            const expectedLength = tripleCount * 5; // 每个三张带一对
            
            if (totalLength && expectedLength !== totalLength) return;
            
            const usedRanks = [];
            plane.cards.forEach(c => {
                if (!usedRanks.includes(c.rank)) {
                    usedRanks.push(c.rank);
                }
            });
            
            const otherPairs = pairs.filter(p => !usedRanks.includes(p.mainRank));
            
            if (otherPairs.length >= tripleCount) {
                let allCards = [...plane.cards];
                for (let i = 0; i < tripleCount; i++) {
                    allCards.push(...otherPairs[i].cards);
                }
                patterns.push(new CardPattern(CardPattern.TYPES.TRIPLE_STRAIGHT_WITH_PAIRS, allCards, plane.mainRank));
            }
        });
        
        return patterns;
    }

    /**
     * 查找四带二
     * @private
     * @param {number} minRank - 最小等级
     * @returns {Array<CardPattern>} 牌型数组
     */
    _findFourWithTwo(minRank = 0) {
        const patterns = [];
        const bombs = this._findBombs(minRank);
        const cards = this.handCards.getCards();
        
        bombs.forEach(bomb => {
            const mainRank = bomb.mainRank;
            const otherCards = cards.filter(c => c.rank !== mainRank);
            
            if (otherCards.length >= 2) {
                const extraCards = otherCards.slice(0, 2);
                const allCards = [...bomb.cards, ...extraCards];
                patterns.push(new CardPattern(CardPattern.TYPES.FOUR_WITH_TWO, allCards, mainRank));
            }
        });
        
        return patterns;
    }

    /**
     * 查找四带两对
     * @private
     * @param {number} minRank - 最小等级
     * @returns {Array<CardPattern>} 牌型数组
     */
    _findFourWithPairs(minRank = 0) {
        const patterns = [];
        const bombs = this._findBombs(minRank);
        const pairs = this._findPairs();
        const cards = this.handCards.getCards();
        
        bombs.forEach(bomb => {
            const mainRank = bomb.mainRank;
            const otherPairs = pairs.filter(p => p.mainRank !== mainRank);
            
            if (otherPairs.length >= 2) {
                let allCards = [...bomb.cards];
                allCards.push(...otherPairs[0].cards);
                allCards.push(...otherPairs[1].cards);
                patterns.push(new CardPattern(CardPattern.TYPES.FOUR_WITH_PAIRS, allCards, mainRank));
            }
        });
        
        return patterns;
    }

    /**
     * 查找炸弹
     * @private
     * @param {number} minRank - 最小等级
     * @returns {Array<CardPattern>} 牌型数组
     */
    _findBombs(minRank = 0) {
        const patterns = [];
        const counts = this.handCards.countByRank();
        const cards = this.handCards.getCards();
        
        for (const rank in counts) {
            if (counts[rank] >= 4 && parseInt(rank) > minRank) {
                const bombCards = cards.filter(c => c.rank === parseInt(rank)).slice(0, 4);
                patterns.push(new CardPattern(CardPattern.TYPES.BOMB, bombCards, parseInt(rank)));
            }
        }
        
        return patterns;
    }

    /**
     * 查找王炸
     * @private
     * @returns {CardPattern|null} 王炸牌型或null
     */
    _findRocket() {
        const cards = this.handCards.getCards();
        const smallJoker = cards.find(c => c.value === 'small_joker');
        const bigJoker = cards.find(c => c.value === 'big_joker');
        
        if (smallJoker && bigJoker) {
            return new CardPattern(CardPattern.TYPES.ROCKET, [smallJoker, bigJoker], 17);
        }
        return null;
    }
}