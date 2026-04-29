/**
 * 扑克牌类
 * 表示单张扑克牌，包含花色、面值、大小等属性
 */
class Card {
    /**
     * 扑克牌构造函数
     * @param {string} suit - 花色 (spade, heart, diamond, club, joker)
     * @param {string} value - 面值 (3,4,5,6,7,8,9,10,J,Q,K,A,2, small_joker, big_joker)
     */
    constructor(suit, value) {
        this.suit = suit;
        this.value = value;
        this.isGolden = false;
        this.rank = this._calculateRank();
        this.pointValue = this._calculatePointValue();
        this.element = null;
    }

    /**
     * 计算牌的等级（用于比较大小）
     * @returns {number} 等级值
     */
    _calculateRank() {
        const rankMap = {
            '3': 3,
            '4': 4,
            '5': 5,
            '6': 6,
            '7': 7,
            '8': 8,
            '9': 9,
            '10': 10,
            'J': 11,
            'Q': 12,
            'K': 13,
            'A': 14,
            '2': 15,
            'small_joker': 16,
            'big_joker': 17
        };
        return rankMap[this.value] || 0;
    }

    /**
     * 计算牌的点数（用于顺子等牌型判断）
     * @returns {number} 点数值
     */
    _calculatePointValue() {
        const pointMap = {
            '3': 3,
            '4': 4,
            '5': 5,
            '6': 6,
            '7': 7,
            '8': 8,
            '9': 9,
            '10': 10,
            'J': 11,
            'Q': 12,
            'K': 13,
            'A': 14,
            '2': 15,
            'small_joker': 16,
            'big_joker': 17
        };
        return pointMap[this.value] || 0;
    }

    /**
     * 获取牌的显示值
     * @returns {string} 显示值
     */
    getDisplayValue() {
        if (this.value === 'small_joker') {
            return '小';
        } else if (this.value === 'big_joker') {
            return '大';
        }
        return this.value;
    }

    /**
     * 获取牌的花色显示
     * @returns {string} 花色符号
     */
    getSuitSymbol() {
        const suitSymbols = {
            'spade': '♠',
            'heart': '♥',
            'diamond': '♦',
            'club': '♣',
            'joker': '👑'
        };
        return suitSymbols[this.suit] || '';
    }

    /**
     * 判断牌是否为红色
     * @returns {boolean} 是否为红色
     */
    isRed() {
        return this.suit === 'heart' || this.suit === 'diamond' || this.value === 'big_joker';
    }

    /**
     * 判断牌是否为大小王
     * @returns {boolean} 是否为大小王
     */
    isJoker() {
        return this.value === 'small_joker' || this.value === 'big_joker';
    }

    /**
     * 设置为黄金牌（癞子牌）
     */
    setGolden() {
        this.isGolden = true;
    }

    /**
     * 创建DOM元素
     * @returns {HTMLElement} 扑克牌元素
     */
    createElement() {
        if (this.element) {
            return this.element;
        }

        const cardDiv = document.createElement('div');
        cardDiv.className = 'card';
        cardDiv.dataset.suit = this.suit;
        cardDiv.dataset.value = this.value;
        cardDiv.dataset.rank = this.rank;

        if (this.isRed()) {
            cardDiv.classList.add('red');
        } else {
            cardDiv.classList.add('black');
        }

        if (this.isGolden) {
            cardDiv.classList.add('golden');
        }

        const displayValue = this.getDisplayValue();
        const suitSymbol = this.getSuitSymbol();

        const topLeft = document.createElement('div');
        topLeft.className = 'top-left';
        topLeft.innerHTML = `${displayValue}<br>${suitSymbol}`;

        const center = document.createElement('div');
        center.className = 'center';
        center.innerHTML = suitSymbol;

        const bottomRight = document.createElement('div');
        bottomRight.className = 'bottom-right';
        bottomRight.innerHTML = `${displayValue}<br>${suitSymbol}`;

        cardDiv.appendChild(topLeft);
        cardDiv.appendChild(center);
        cardDiv.appendChild(bottomRight);

        this.element = cardDiv;
        return cardDiv;
    }

    /**
     * 比较两张牌的大小
     * @param {Card} otherCard - 另一张牌
     * @returns {number} 比较结果：1表示当前牌大，-1表示小，0表示相等
     */
    compareTo(otherCard) {
        if (this.rank > otherCard.rank) {
            return 1;
        } else if (this.rank < otherCard.rank) {
            return -1;
        }
        return 0;
    }

    /**
     * 判断当前牌是否大于另一张牌
     * @param {Card} otherCard - 另一张牌
     * @returns {boolean} 是否大于
     */
    isGreaterThan(otherCard) {
        return this.compareTo(otherCard) > 0;
    }

    /**
     * 判断当前牌是否等于另一张牌
     * @param {Card} otherCard - 另一张牌
     * @returns {boolean} 是否相等
     */
    isEqualTo(otherCard) {
        return this.compareTo(otherCard) === 0;
    }

    /**
     * 克隆当前牌
     * @returns {Card} 克隆的牌
     */
    clone() {
        const clonedCard = new Card(this.suit, this.value);
        clonedCard.isGolden = this.isGolden;
        return clonedCard;
    }

    /**
     * 获取牌的唯一标识
     * @returns {string} 唯一标识
     */
    getUniqueId() {
        return `${this.suit}_${this.value}`;
    }
}

/**
 * 牌组类
 * 用于管理一组牌，提供排序、查找等功能
 */
class CardCollection {
    /**
     * 构造函数
     * @param {Array<Card>} cards - 初始牌组
     */
    constructor(cards = []) {
        this.cards = [...cards];
    }

    /**
     * 添加一张牌
     * @param {Card} card - 要添加的牌
     */
    add(card) {
        this.cards.push(card);
    }

    /**
     * 添加多张牌
     * @param {Array<Card>} cards - 要添加的牌数组
     */
    addAll(cards) {
        this.cards.push(...cards);
    }

    /**
     * 移除一张牌
     * @param {Card} card - 要移除的牌
     * @returns {boolean} 是否成功移除
     */
    remove(card) {
        const index = this.cards.findIndex(c => c.getUniqueId() === card.getUniqueId());
        if (index !== -1) {
            this.cards.splice(index, 1);
            return true;
        }
        return false;
    }

    /**
     * 移除多张牌
     * @param {Array<Card>} cards - 要移除的牌数组
     */
    removeAll(cards) {
        cards.forEach(card => this.remove(card));
    }

    /**
     * 清空牌组
     */
    clear() {
        this.cards = [];
    }

    /**
     * 获取牌组大小
     * @returns {number} 牌的数量
     */
    size() {
        return this.cards.length;
    }

    /**
     * 判断牌组是否为空
     * @returns {boolean} 是否为空
     */
    isEmpty() {
        return this.cards.length === 0;
    }

    /**
     * 按牌的大小排序（从小到大）
     */
    sortByRank() {
        this.cards.sort((a, b) => a.compareTo(b));
    }

    /**
     * 按牌的大小排序（从大到小）
     */
    sortByRankDescending() {
        this.cards.sort((a, b) => b.compareTo(a));
    }

    /**
     * 洗牌
     */
    shuffle() {
        for (let i = this.cards.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [this.cards[i], this.cards[j]] = [this.cards[j], this.cards[i]];
        }
    }

    /**
     * 获取所有牌
     * @returns {Array<Card>} 牌数组
     */
    getCards() {
        return [...this.cards];
    }

    /**
     * 获取指定索引的牌
     * @param {number} index - 索引
     * @returns {Card|null} 牌或null
     */
    get(index) {
        return this.cards[index] || null;
    }

    /**
     * 随机抽取一张牌
     * @returns {Card|null} 抽取的牌或null
     */
    drawRandom() {
        if (this.isEmpty()) {
            return null;
        }
        const index = Math.floor(Math.random() * this.cards.length);
        return this.cards.splice(index, 1)[0];
    }

    /**
     * 从顶部抽取一张牌
     * @returns {Card|null} 抽取的牌或null
     */
    drawTop() {
        if (this.isEmpty()) {
            return null;
        }
        return this.cards.shift();
    }

    /**
     * 统计每种点数的牌的数量
     * @returns {Object} 点数到数量的映射
     */
    countByRank() {
        const counts = {};
        this.cards.forEach(card => {
            const rank = card.rank;
            counts[rank] = (counts[rank] || 0) + 1;
        });
        return counts;
    }

    /**
     * 查找黄金牌
     * @returns {Array<Card>} 黄金牌数组
     */
    getGoldenCards() {
        return this.cards.filter(card => card.isGolden);
    }

    /**
     * 克隆牌组
     * @returns {CardCollection} 克隆的牌组
     */
    clone() {
        const clonedCards = this.cards.map(card => card.clone());
        return new CardCollection(clonedCards);
    }
}

/**
 * 牌型类
 * 表示一种出牌组合，包含牌型类型、主牌等信息
 */
class CardPattern {
    /**
     * 构造函数
     * @param {string} type - 牌型类型
     * @param {Array<Card>} cards - 牌数组
     * @param {number} mainRank - 主牌等级（用于比较大小）
     */
    constructor(type, cards, mainRank) {
        this.type = type;
        this.cards = cards;
        this.mainRank = mainRank;
    }

    /**
     * 牌型类型常量
     */
    static get TYPES() {
        return {
            SINGLE: 'single',           // 单张
            PAIR: 'pair',               // 对子
            TRIPLE: 'triple',           // 三张
            TRIPLE_WITH_ONE: 'triple_one', // 三带一
            TRIPLE_WITH_TWO: 'triple_two', // 三带二
            STRAIGHT: 'straight',       // 顺子
            DOUBLE_STRAIGHT: 'double_straight', // 连对
            TRIPLE_STRAIGHT: 'triple_straight', // 飞机不带
            TRIPLE_STRAIGHT_WITH_SINGLES: 'triple_straight_singles', // 飞机带单张
            TRIPLE_STRAIGHT_WITH_PAIRS: 'triple_straight_pairs', // 飞机带对子
            FOUR_WITH_TWO: 'four_two', // 四带二
            FOUR_WITH_PAIRS: 'four_pairs', // 四带两对
            BOMB: 'bomb',               // 炸弹
            ROCKET: 'rocket'            // 王炸
        };
    }

    /**
     * 比较两个牌型的大小
     * @param {CardPattern} otherPattern - 另一个牌型
     * @returns {number} 比较结果：1表示当前牌型大，-1表示小，0表示相等
     */
    compareTo(otherPattern) {
        // 王炸比任何牌型都大
        if (this.type === CardPattern.TYPES.ROCKET) {
            return 1;
        }
        if (otherPattern.type === CardPattern.TYPES.ROCKET) {
            return -1;
        }

        // 炸弹比非炸弹大
        if (this.type === CardPattern.TYPES.BOMB && otherPattern.type !== CardPattern.TYPES.BOMB) {
            return 1;
        }
        if (otherPattern.type === CardPattern.TYPES.BOMB && this.type !== CardPattern.TYPES.BOMB) {
            return -1;
        }

        // 相同类型比较主牌
        if (this.type === otherPattern.type) {
            // 特殊处理：顺子、连对、飞机需要检查长度
            const lengthTypes = [
                CardPattern.TYPES.STRAIGHT,
                CardPattern.TYPES.DOUBLE_STRAIGHT,
                CardPattern.TYPES.TRIPLE_STRAIGHT,
                CardPattern.TYPES.TRIPLE_STRAIGHT_WITH_SINGLES,
                CardPattern.TYPES.TRIPLE_STRAIGHT_WITH_PAIRS
            ];
            
            if (lengthTypes.includes(this.type)) {
                if (this.cards.length !== otherPattern.cards.length) {
                    return 0; // 长度不同，无法比较
                }
            }

            if (this.mainRank > otherPattern.mainRank) {
                return 1;
            } else if (this.mainRank < otherPattern.mainRank) {
                return -1;
            }
            return 0;
        }

        // 不同类型，无法比较
        return 0;
    }

    /**
     * 判断当前牌型是否大于另一个牌型
     * @param {CardPattern} otherPattern - 另一个牌型
     * @returns {boolean} 是否大于
     */
    isGreaterThan(otherPattern) {
        return this.compareTo(otherPattern) > 0;
    }
}