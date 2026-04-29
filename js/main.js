/**
 * 游戏主程序
 * 负责UI交互和游戏流程控制
 */
class GameUI {
    /**
     * 构造函数
     */
    constructor() {
        this.game = new Game();
        this.selectedCards = [];
        this.init();
    }

    /**
     * 初始化
     */
    init() {
        this.game.init();
        this.bindEvents();
        this.showScreen('start-screen');
    }

    /**
     * 绑定事件
     */
    bindEvents() {
        // 开始按钮
        const startButton = document.getElementById('start-button');
        startButton.addEventListener('click', () => this.startGame());

        // 抢地主按钮
        const callLandlordButton = document.getElementById('call-landlord');
        callLandlordButton.addEventListener('click', () => this.handleCallLandlord(true));

        const notCallLandlordButton = document.getElementById('not-call-landlord');
        notCallLandlordButton.addEventListener('click', () => this.handleCallLandlord(false));

        // 明牌按钮
        const revealButton = document.getElementById('reveal-cards');
        revealButton.addEventListener('click', () => this.handleRevealCards(true));

        const notRevealButton = document.getElementById('not-reveal-cards');
        notRevealButton.addEventListener('click', () => this.handleRevealCards(false));

        // 出牌按钮
        const playButton = document.getElementById('play-button');
        playButton.addEventListener('click', () => this.handlePlayCards());

        // 不要按钮
        const passButton = document.getElementById('pass-button');
        passButton.addEventListener('click', () => this.handlePass());

        // 提示按钮
        const hintButton = document.getElementById('hint-button');
        hintButton.addEventListener('click', () => this.handleHint());

        // 重新开始按钮
        const restartButton = document.getElementById('restart-button');
        restartButton.addEventListener('click', () => this.restartGame());
    }

    /**
     * 显示指定屏幕
     * @param {string} screenId - 屏幕ID
     */
    showScreen(screenId) {
        const screens = document.querySelectorAll('.screen');
        screens.forEach(screen => {
            screen.classList.add('hidden');
        });

        const targetScreen = document.getElementById(screenId);
        if (targetScreen) {
            targetScreen.classList.remove('hidden');
        }
    }

    /**
     * 开始游戏
     */
    startGame() {
        const startingPlayerIndex = this.game.start();
        this.showScreen('landlord-screen');
        
        // 更新界面显示
        this.updatePlayerInfo();
        this.showBottomCards(true);
        
        // 如果当前是AI玩家叫地主，自动处理
        if (startingPlayerIndex !== 0) {
            this.handleAICallLandlord(startingPlayerIndex);
        } else {
            // 玩家叫地主
            document.getElementById('landlord-message').textContent = '是否叫地主？';
            this.enableLandlordButtons(true);
        }
    }

    /**
     * 处理AI叫地主
     * @param {number} playerIndex - AI玩家索引
     */
    handleAICallLandlord(playerIndex) {
        this.enableLandlordButtons(false);
        document.getElementById('landlord-message').textContent = `玩家${playerIndex + 1}正在思考...`;
        
        // AI有50%概率叫地主
        setTimeout(() => {
            const wantsToCall = Math.random() < 0.5;
            const result = this.game.callLandlord(playerIndex, wantsToCall);
            
            if (result.landlordDecided) {
                // 地主已确定
                this.onLandlordDecided();
            } else {
                // 下一个玩家
                if (result.nextPlayer === 0) {
                    // 轮到玩家
                    document.getElementById('landlord-message').textContent = '是否叫地主？';
                    this.enableLandlordButtons(true);
                } else {
                    // 继续AI
                    this.handleAICallLandlord(result.nextPlayer);
                }
            }
        }, 1000);
    }

    /**
     * 处理叫地主
     * @param {boolean} wantsToCall - 是否叫地主
     */
    handleCallLandlord(wantsToCall) {
        this.enableLandlordButtons(false);
        
        const result = this.game.callLandlord(0, wantsToCall);
        
        if (result.landlordDecided) {
            this.onLandlordDecided();
        } else {
            // 下一个玩家
            this.handleAICallLandlord(result.nextPlayer);
        }
    }

    /**
     * 地主确定后
     */
    onLandlordDecided() {
        const landlord = this.game.players[this.game.landlordIndex];
        
        // 更新界面
        this.updatePlayerInfo();
        this.updateHandCards();
        this.showBottomCards(false);
        
        // 显示底牌
        this.revealBottomCards();
        
        // 如果地主是玩家，显示明牌选择
        if (this.game.landlordIndex === 0) {
            this.showScreen('reveal-screen');
        } else {
            // AI地主，随机选择是否明牌
            const reveal = Math.random() < 0.3;
            this.game.revealCards(reveal);
            this.startPlayingPhase();
        }
    }

    /**
     * 处理明牌选择
     * @param {boolean} reveal - 是否明牌
     */
    handleRevealCards(reveal) {
        this.game.revealCards(reveal);
        this.startPlayingPhase();
    }

    /**
     * 开始出牌阶段
     */
    startPlayingPhase() {
        this.showScreen('game-screen');
        this.updateAllUI();
        
        // 如果当前是AI回合，自动出牌
        if (this.game.currentPlayerIndex !== 0) {
            setTimeout(() => this.handleAITurn(), 1000);
        } else {
            this.updateActionButtons();
        }
    }

    /**
     * 更新所有UI
     */
    updateAllUI() {
        this.updatePlayerInfo();
        this.updateHandCards();
        this.updatePlayedCards();
        this.updateGameStatus();
        this.updateActionButtons();
    }

    /**
     * 更新玩家信息
     */
    updatePlayerInfo() {
        const playerAreas = document.querySelectorAll('.player-area');
        
        this.game.players.forEach((player, index) => {
            const area = playerAreas[index];
            if (!area) return;
            
            const roleElement = area.querySelector('.player-role');
            const scoreElement = area.querySelector('.score-value');
            const nameElement = area.querySelector('.player-name');
            
            // 更新角色
            if (player.isLandlord()) {
                roleElement.textContent = '地主';
                roleElement.classList.remove('farmer');
            } else {
                roleElement.textContent = '农民';
                roleElement.classList.add('farmer');
            }
            
            // 更新得分
            scoreElement.textContent = player.score;
            
            // 更新手牌数量显示（对于AI玩家）
            if (index !== 0) {
                const cardCount = player.getHandCardCount();
                nameElement.textContent = `${index === 1 ? '农民' : '农民'} (${cardCount}张)`;
            }
        });
    }

    /**
     * 更新手牌显示
     */
    updateHandCards() {
        // 更新玩家自己的手牌
        const myCardsContainer = document.querySelector('.my-cards');
        this._renderPlayerCards(this.game.players[0], myCardsContainer, false);
        
        // 更新其他玩家的手牌（背面显示）
        const leftPlayer = this.game.players[1];
        const leftCardsContainer = document.querySelector('.back-cards-vertical');
        this._renderBackCards(leftPlayer.getHandCardCount(), leftCardsContainer, true);
        
        const topPlayer = this.game.players[2];
        const topCardsContainer = document.querySelector('.back-cards');
        this._renderBackCards(topPlayer.getHandCardCount(), topCardsContainer, false);
    }

    /**
     * 渲染玩家手牌
     * @private
     * @param {Player} player - 玩家
     * @param {HTMLElement} container - 容器
     * @param {boolean} showBack - 是否显示背面
     */
    _renderPlayerCards(player, container, showBack) {
        container.innerHTML = '';
        
        if (showBack) {
            const cardCount = player.getHandCardCount();
            this._renderBackCards(cardCount, container, false);
            return;
        }
        
        const cards = player.handCards.getCards();
        this.selectedCards = [];
        
        cards.forEach((card, index) => {
            const cardElement = card.createElement();
            cardElement.classList.add('dealing');
            
            // 添加点击事件
            cardElement.addEventListener('click', () => {
                this.toggleCardSelection(card, cardElement);
            });
            
            container.appendChild(cardElement);
        });
    }

    /**
     * 渲染背面牌
     * @private
     * @param {number} count - 牌的数量
     * @param {HTMLElement} container - 容器
     * @param {boolean} vertical - 是否垂直排列
     */
    _renderBackCards(count, container, vertical) {
        container.innerHTML = '';
        
        for (let i = 0; i < count; i++) {
            const backCard = document.createElement('div');
            backCard.className = 'back-card';
            container.appendChild(backCard);
        }
    }

    /**
     * 显示底牌区域
     * @param {boolean} show - 是否显示
     */
    showBottomCards(show) {
        const deckCards = document.querySelector('.deck-cards');
        deckCards.style.display = show ? 'block' : 'none';
    }

    /**
     * 翻开底牌
     */
    revealBottomCards() {
        const deckContainer = document.querySelector('.deck-cards-container');
        deckContainer.innerHTML = '';
        
        this.game.bottomCards.forEach(card => {
            const cardElement = card.createElement();
            cardElement.classList.add('dealing');
            deckContainer.appendChild(cardElement);
        });
    }

    /**
     * 切换牌的选中状态
     * @param {Card} card - 牌
     * @param {HTMLElement} element - 元素
     */
    toggleCardSelection(card, element) {
        const index = this.selectedCards.findIndex(c => c.getUniqueId() === card.getUniqueId());
        
        if (index === -1) {
            // 选中
            this.selectedCards.push(card);
            element.classList.add('selected');
        } else {
            // 取消选中
            this.selectedCards.splice(index, 1);
            element.classList.remove('selected');
        }
    }

    /**
     * 处理出牌
     */
    handlePlayCards() {
        if (this.selectedCards.length === 0) {
            this.setStatusMessage('请选择要出的牌！');
            return;
        }
        
        const result = this.game.playCards(0, this.selectedCards);
        
        if (result.success) {
            // 出牌成功
            this.selectedCards = [];
            this.updatePlayedCards(0, result.pattern.cards);
            this.updateAllUI();
            
            if (result.gameOver) {
                this.showGameOver();
            } else {
                setTimeout(() => this.handleAITurn(), 1000);
            }
        } else {
            // 出牌失败
            this.setStatusMessage(result.message);
        }
    }

    /**
     * 处理跳过
     */
    handlePass() {
        const result = this.game.pass(0);
        
        if (result.success) {
            // 跳过成功
            this.selectedCards = [];
            this.updatePlayedCards(0, null);
            this.updateAllUI();
            
            if (result.drawnCard) {
                this.setStatusMessage(`你跳过了，从上家抽取了一张牌`);
            }
            
            setTimeout(() => this.handleAITurn(), 1000);
        } else {
            // 跳过失败
            this.setStatusMessage(result.message);
        }
    }

    /**
     * 处理提示
     */
    handleHint() {
        const hintCards = this.game.hint(0);
        
        if (hintCards) {
            // 清除之前的选中
            this.selectedCards = [];
            const myCardsContainer = document.querySelector('.my-cards');
            const cardElements = myCardsContainer.querySelectorAll('.card');
            cardElements.forEach(el => el.classList.remove('selected'));
            
            // 选中提示的牌
            hintCards.forEach(hintCard => {
                const cardElements = myCardsContainer.querySelectorAll('.card');
                cardElements.forEach(element => {
                    const suit = element.dataset.suit;
                    const value = element.dataset.value;
                    
                    if (suit === hintCard.suit && value === hintCard.value) {
                        this.toggleCardSelection(hintCard, element);
                    }
                });
            });
            
            this.setStatusMessage('已为您选择合适的牌');
        } else {
            this.setStatusMessage('没有合适的牌可以出，请选择"不要"');
        }
    }

    /**
     * 处理AI回合
     */
    handleAITurn() {
        const playerIndex = this.game.currentPlayerIndex;
        if (playerIndex === 0) return;
        
        const player = this.game.players[playerIndex];
        this.setStatusMessage(`${playerIndex === 1 ? '左边玩家' : '上边玩家'}正在思考...`);
        
        setTimeout(() => {
            // 获取AI决策
            let lastPattern = this.game.lastValidPattern;
            if (lastPattern && this.game.lastPatternPlayerIndex === playerIndex) {
                lastPattern = null;
            }
            
            const decision = player.makeDecision(lastPattern, this.game);
            
            if (decision.action === 'play' && decision.cards) {
                // 出牌
                const result = this.game.playCards(playerIndex, decision.cards);
                
                if (result.success) {
                    this.updatePlayedCards(playerIndex, result.pattern.cards);
                    this.updateAllUI();
                    
                    if (result.gameOver) {
                        this.showGameOver();
                        return;
                    }
                }
            } else {
                // 跳过
                const result = this.game.pass(playerIndex);
                
                if (result.success) {
                    this.updatePlayedCards(playerIndex, null);
                    this.updateAllUI();
                }
            }
            
            // 检查是否轮到玩家
            if (this.game.currentPlayerIndex === 0) {
                this.updateActionButtons();
                this.setStatusMessage('轮到你出牌了');
            } else {
                // 继续AI回合
                setTimeout(() => this.handleAITurn(), 1000);
            }
        }, 1500);
    }

    /**
     * 更新已出的牌
     * @param {number} playerIndex - 玩家索引
     * @param {Array<Card>|null} cards - 已出的牌或null（表示跳过）
     */
    updatePlayedCards(playerIndex, cards) {
        const playerAreas = document.querySelectorAll('.player-area');
        const area = playerAreas[playerIndex];
        
        if (!area) return;
        
        const playedCardsContainer = area.querySelector('.played-cards');
        playedCardsContainer.innerHTML = '';
        
        if (cards === null) {
            // 显示"不要"
            const passText = document.createElement('div');
            passText.textContent = '不要';
            passText.style.fontSize = '1.5rem';
            passText.style.fontWeight = 'bold';
            passText.style.color = '#e74c3c';
            playedCardsContainer.appendChild(passText);
        } else if (cards.length > 0) {
            // 显示出的牌
            cards.forEach(card => {
                const cardElement = card.createElement();
                cardElement.classList.add('playing');
                playedCardsContainer.appendChild(cardElement);
            });
        }
    }

    /**
     * 更新游戏状态
     */
    updateGameStatus() {
        const currentTurnElement = document.getElementById('current-turn');
        const currentPlayer = this.game.players[this.game.currentPlayerIndex];
        
        if (this.game.currentPlayerIndex === 0) {
            currentTurnElement.textContent = '轮到你出牌';
        } else {
            currentTurnElement.textContent = `轮到${this.game.currentPlayerIndex === 1 ? '左边玩家' : '上边玩家'}出牌`;
        }
    }

    /**
     * 更新操作按钮状态
     */
    updateActionButtons() {
        const playButton = document.getElementById('play-button');
        const passButton = document.getElementById('pass-button');
        
        const isPlayerTurn = this.game.currentPlayerIndex === 0;
        
        playButton.disabled = !isPlayerTurn;
        passButton.disabled = !isPlayerTurn;
        
        // 如果必须出牌（没有上家的牌，或上家是自己），禁用"不要"按钮
        if (isPlayerTurn) {
            const mustPlay = !this.game.lastValidPattern || 
                           this.game.lastPatternPlayerIndex === 0;
            passButton.disabled = mustPlay;
        }
    }

    /**
     * 设置状态消息
     * @param {string} message - 消息
     */
    setStatusMessage(message) {
        const statusElement = document.getElementById('status-message');
        statusElement.textContent = message;
    }

    /**
     * 启用/禁用抢地主按钮
     * @param {boolean} enable - 是否启用
     */
    enableLandlordButtons(enable) {
        const callButton = document.getElementById('call-landlord');
        const notCallButton = document.getElementById('not-call-landlord');
        
        callButton.disabled = !enable;
        notCallButton.disabled = !enable;
    }

    /**
     * 显示游戏结束
     */
    showGameOver() {
        const result = this.game.getGameResult();
        if (!result) return;
        
        // 更新标题
        const resultTitle = document.getElementById('result-title');
        const player = this.game.players[0];
        const playerWon = (player.isLandlord() && result.winnerName === '地主') ||
                         (!player.isLandlord() && result.winnerName === '农民');
        
        resultTitle.textContent = playerWon ? '恭喜你获胜！' : '很遗憾，你输了';
        resultTitle.style.color = playerWon ? '#2ecc71' : '#e74c3c';
        
        // 更新MVP
        const mvpName = document.querySelector('.mvp-name');
        const mvpScore = document.querySelector('.mvp-score');
        
        mvpName.textContent = this._getPlayerDisplayName(result.mvp);
        mvpScore.textContent = `得分: ${result.mvp.score}`;
        
        // 更新排名
        const rankingsList = document.querySelector('.rankings-list');
        rankingsList.innerHTML = '';
        
        result.sortedPlayers.forEach((player, index) => {
            const item = document.createElement('div');
            item.className = 'ranking-item';
            
            const rankSpan = document.createElement('span');
            rankSpan.textContent = `${index + 1}. ${this._getPlayerDisplayName(player)}`;
            
            const scoreSpan = document.createElement('span');
            scoreSpan.textContent = player.score;
            
            item.appendChild(rankSpan);
            item.appendChild(scoreSpan);
            rankingsList.appendChild(item);
        });
        
        this.showScreen('end-screen');
    }

    /**
     * 获取玩家显示名称
     * @private
     * @param {Player} player - 玩家
     * @returns {string} 显示名称
     */
    _getPlayerDisplayName(player) {
        const index = this.game.players.indexOf(player);
        const role = player.isLandlord() ? '地主' : '农民';
        
        if (index === 0) {
            return `我 (${role})`;
        } else if (index === 1) {
            return `左边玩家 (${role})`;
        } else {
            return `上边玩家 (${role})`;
        }
    }

    /**
     * 重新开始游戏
     */
    restartGame() {
        this.game.reset();
        this.selectedCards = [];
        this.startGame();
    }
}

// 页面加载完成后初始化游戏
document.addEventListener('DOMContentLoaded', () => {
    new GameUI();
});