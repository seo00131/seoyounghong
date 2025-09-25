class ApplePuzzleGame {
    constructor() {
        this.grid = [];
        this.selectedApples = [];
        this.score = 0;
        this.timeLeft = 60;
        this.isGameActive = true;
        this.isDragging = false;
        this.dragStart = null;
        this.dragEnd = null;
        this.dragSelection = null;
        this.isGameStarted = false;
        
        // 오디오 관련
        this.audioContext = null;
        this.bgmGain = null;
        this.bgmOscillator = null;
        this.bgmPlaying = false;
        this.volume = 0.3;
        this.bestScore = 0;
        
        this.initializeIntro();
        this.setupEventListeners();
        this.initializeAudio();
        this.loadBestScore();
    }

    initializeIntro() {
        // 인트로 화면 표시
        document.getElementById('intro-screen').classList.remove('hidden');
        document.getElementById('game-screen').classList.add('hidden');
    }

    initializeGame() {
        this.createGrid();
        this.renderGrid();
        this.updateDisplay();
        this.startTimer();
    }

    startGame() {
        this.isGameStarted = true;
        this.isGameActive = true;
        this.score = 0;
        this.timeLeft = 60;
        this.selectedApples = [];
        
        // 화면 전환
        document.getElementById('intro-screen').classList.add('hidden');
        document.getElementById('game-screen').classList.remove('hidden');
        
        // 게임 초기화
        this.initializeGame();
        
        // 배경음악 시작
        this.startBGM();
    }

    returnToIntro() {
        this.isGameStarted = false;
        this.isGameActive = false;
        
        // 타이머 정지
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
        }
        
        // 배경음악 정지
        this.stopBGM();
        
        // 화면 전환
        document.getElementById('game-screen').classList.add('hidden');
        document.getElementById('intro-screen').classList.remove('hidden');
    }

    initializeAudio() {
        try {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
            this.bgmGain = this.audioContext.createGain();
            this.bgmGain.connect(this.audioContext.destination);
            this.bgmGain.gain.value = this.volume;
        } catch (error) {
            console.log('Web Audio API not supported');
        }
    }

    createBGM() {
        if (!this.audioContext || this.bgmPlaying) return;
        
        this.bgmPlaying = true;
        
        // 레트로 게임 음악 멜로디 (간단한 8비트 스타일)
        const melody = [
            { freq: 523.25, duration: 0.3 }, // C5
            { freq: 587.33, duration: 0.3 }, // D5
            { freq: 659.25, duration: 0.3 }, // E5
            { freq: 698.46, duration: 0.3 }, // F5
            { freq: 783.99, duration: 0.3 }, // G5
            { freq: 880.00, duration: 0.3 }, // A5
            { freq: 987.77, duration: 0.3 }, // B5
            { freq: 1046.50, duration: 0.6 }, // C6
            { freq: 987.77, duration: 0.3 }, // B5
            { freq: 880.00, duration: 0.3 }, // A5
            { freq: 783.99, duration: 0.3 }, // G5
            { freq: 698.46, duration: 0.3 }, // F5
            { freq: 659.25, duration: 0.3 }, // E5
            { freq: 587.33, duration: 0.3 }, // D5
            { freq: 523.25, duration: 0.6 }, // C5
        ];
        
        this.playMelody(melody, 0);
    }

    playMelody(melody, index) {
        if (!this.bgmPlaying || index >= melody.length) {
            if (this.bgmPlaying) {
                // 멜로디 반복
                setTimeout(() => this.playMelody(melody, 0), 500);
            }
            return;
        }
        
        const note = melody[index];
        this.playNote(note.freq, note.duration);
        
        setTimeout(() => {
            this.playMelody(melody, index + 1);
        }, note.duration * 1000);
    }

    playNote(frequency, duration) {
        if (!this.audioContext) return;
        
        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(this.bgmGain);
        
        // 8비트 스타일을 위한 사각파 사용
        oscillator.type = 'square';
        oscillator.frequency.setValueAtTime(frequency, this.audioContext.currentTime);
        
        // ADSR 엔벨로프
        gainNode.gain.setValueAtTime(0, this.audioContext.currentTime);
        gainNode.gain.linearRampToValueAtTime(0.1, this.audioContext.currentTime + 0.01);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + duration);
        
        oscillator.start(this.audioContext.currentTime);
        oscillator.stop(this.audioContext.currentTime + duration);
    }

    startBGM() {
        if (this.bgmPlaying) return;
        this.createBGM();
    }

    stopBGM() {
        this.bgmPlaying = false;
        if (this.bgmOscillator) {
            this.bgmOscillator.stop();
            this.bgmOscillator = null;
        }
    }

    setVolume(volume) {
        this.volume = volume;
        if (this.bgmGain) {
            this.bgmGain.gain.value = volume;
        }
    }

    playSuccessSound() {
        if (!this.audioContext) return;
        
        // 성공 사운드 (상승하는 톤)
        const frequencies = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
        
        frequencies.forEach((freq, index) => {
            setTimeout(() => {
                this.playNote(freq, 0.1);
            }, index * 100);
        });
    }

    createGrid() {
        this.grid = [];
        for (let row = 0; row < 8; row++) {
            this.grid[row] = [];
            for (let col = 0; col < 15; col++) {
                this.grid[row][col] = {
                    number: Math.floor(Math.random() * 9) + 1,
                    isRemoved: false,
                    element: null
                };
            }
        }
    }

    renderGrid() {
        const gameGrid = document.getElementById('game-grid');
        gameGrid.innerHTML = '';
        
        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 15; col++) {
                const apple = document.createElement('div');
                apple.className = 'apple';
                apple.textContent = this.grid[row][col].number;
                apple.dataset.row = row;
                apple.dataset.col = col;
                
                if (this.grid[row][col].isRemoved) {
                    apple.classList.add('removed');
                }
                
                this.grid[row][col].element = apple;
                gameGrid.appendChild(apple);
            }
        }
    }

    setupEventListeners() {
        const gameGrid = document.getElementById('game-grid');
        
        // 마우스 이벤트
        gameGrid.addEventListener('mousedown', this.handleMouseDown.bind(this));
        gameGrid.addEventListener('mousemove', this.handleMouseMove.bind(this));
        gameGrid.addEventListener('mouseup', this.handleMouseUp.bind(this));
        gameGrid.addEventListener('mouseleave', this.handleMouseUp.bind(this));
        
        // 터치 이벤트 (모바일 지원)
        gameGrid.addEventListener('touchstart', this.handleTouchStart.bind(this));
        gameGrid.addEventListener('touchmove', this.handleTouchMove.bind(this));
        gameGrid.addEventListener('touchend', this.handleTouchEnd.bind(this));
        
        // 인트로 화면 버튼 이벤트
        document.getElementById('play-button').addEventListener('click', () => {
            this.startGame();
        });
        
        // BGM 체크박스 이벤트
        document.getElementById('bgm').addEventListener('change', (e) => {
            if (e.target.checked) {
                if (this.isGameStarted) {
                    this.startBGM();
                }
            } else {
                this.stopBGM();
            }
        });
        
        // 볼륨 슬라이더 이벤트
        document.getElementById('volume').addEventListener('input', (e) => {
            const volume = e.target.value / 100;
            this.setVolume(volume);
        });
        
        // 게임 화면 버튼 이벤트
        document.getElementById('intro-btn').addEventListener('click', () => {
            this.returnToIntro();
        });
        
        const skipBtn = document.getElementById('skip-btn');
        if (skipBtn) {
            skipBtn.addEventListener('click', () => {
                if (!this.isGameActive) return;
                this.endGame();
            });
        }
        
        document.getElementById('restart-btn').addEventListener('click', () => {
            this.resetGame();
            this.hideGameOverModal();
        });
    }

    handleMouseDown(e) {
        if (!this.isGameActive) return;
        
        // 게임 그리드 영역에서 드래그 시작 (사과가 아니어도 가능)
        if (e.target.closest('#game-grid')) {
            this.isDragging = true;
            const rect = e.currentTarget.getBoundingClientRect();
            this.dragStart = {
                x: e.clientX - rect.left,
                y: e.clientY - rect.top
            };
            
            this.clearSelection();
            
            // 사과를 직접 클릭한 경우 해당 사과 선택
            if (e.target.classList.contains('apple') && !e.target.classList.contains('removed')) {
                this.selectApple(e.target);
            }
            
            console.log('드래그 시작');
        }
    }

    handleMouseMove(e) {
        if (!this.isDragging || !this.isGameActive) return;
        
        const rect = e.currentTarget.getBoundingClientRect();
        this.dragEnd = {
            x: e.clientX - rect.left,
            y: e.clientY - rect.top
        };
        
        this.updateDragSelection();
        
        // 드래그 범위 내의 모든 사과를 선택
        this.selectApplesInRange();
    }

    handleMouseUp(e) {
        if (!this.isDragging) return;
        
        this.isDragging = false;
        this.clearDragSelection();
        
        // 실시간으로 처리되지 않은 경우에만 마지막 확인
        if (this.selectedApples.length > 0) {
            this.checkSelection();
        }
    }

    handleTouchStart(e) {
        e.preventDefault();
        const touch = e.touches[0];
        const rect = e.currentTarget.getBoundingClientRect();
        this.dragStart = {
            x: touch.clientX - rect.left,
            y: touch.clientY - rect.top
        };
        
        // 게임 그리드 영역에서 터치 시작
        const target = document.elementFromPoint(touch.clientX, touch.clientY);
        if (target && target.closest('#game-grid')) {
            this.isDragging = true;
            this.clearSelection();
            
            // 사과를 직접 터치한 경우 해당 사과 선택
            if (target.classList.contains('apple') && !target.classList.contains('removed')) {
                this.selectApple(target);
            }
            
            console.log('터치 드래그 시작');
        }
    }

    handleTouchMove(e) {
        if (!this.isDragging || !this.isGameActive) return;
        
        e.preventDefault();
        const touch = e.touches[0];
        const rect = e.currentTarget.getBoundingClientRect();
        this.dragEnd = {
            x: touch.clientX - rect.left,
            y: touch.clientY - rect.top
        };
        
        this.updateDragSelection();
        
        // 터치 드래그 범위 내의 모든 사과를 선택
        this.selectApplesInRange();
    }

    handleTouchEnd(e) {
        if (!this.isDragging) return;
        
        e.preventDefault();
        this.isDragging = false;
        this.clearDragSelection();
        
        // 실시간으로 처리되지 않은 경우에만 마지막 확인
        if (this.selectedApples.length > 0) {
            this.checkSelection();
        }
    }

    selectApple(appleElement) {
        if (appleElement.classList.contains('removed')) return;
        
        const row = parseInt(appleElement.dataset.row);
        const col = parseInt(appleElement.dataset.col);
        
        // 이미 선택된 사과인지 확인
        if (!this.selectedApples.some(apple => apple.row === row && apple.col === col)) {
            appleElement.classList.add('selected');
            this.selectedApples.push({ row, col, element: appleElement });
            console.log(`사과 선택됨: (${row}, ${col}) - 숫자: ${this.grid[row][col].number}`);
        }
    }

    selectApplesInRange() {
        if (!this.dragStart || !this.dragEnd) return;
        
        const gameGrid = document.getElementById('game-grid');
        const rect = gameGrid.getBoundingClientRect();
        
        const startX = Math.min(this.dragStart.x, this.dragEnd.x);
        const endX = Math.max(this.dragStart.x, this.dragEnd.x);
        const startY = Math.min(this.dragStart.y, this.dragEnd.y);
        const endY = Math.max(this.dragStart.y, this.dragEnd.y);
        
        // 현재 선택된 사과들 초기화
        this.clearSelection();
        
        const apples = gameGrid.querySelectorAll('.apple:not(.removed)');
        let selectedCount = 0;
        
        apples.forEach(apple => {
            const appleRect = apple.getBoundingClientRect();
            const relativeX = appleRect.left - rect.left;
            const relativeY = appleRect.top - rect.top;
            
            // 사과가 드래그 범위와 겹치는지 확인 (더 관대한 선택)
            const appleLeft = relativeX;
            const appleRight = relativeX + appleRect.width;
            const appleTop = relativeY;
            const appleBottom = relativeY + appleRect.height;
            
            // 사과와 드래그 범위가 겹치는지 확인
            const isOverlapping = !(appleRight < startX || appleLeft > endX || appleBottom < startY || appleTop > endY);
            
            if (isOverlapping) {
                this.selectApple(apple);
                selectedCount++;
            }
        });
        
        console.log(`드래그 범위: (${startX}, ${startY}) ~ (${endX}, ${endY}), 선택된 사과: ${selectedCount}개`);
        
        // 실시간으로 합이 10인지 확인
        this.checkSelectionInRealTime();
    }

    updateDragSelection() {
        if (!this.dragStart || !this.dragEnd) return;
        
        if (this.dragSelection) {
            this.dragSelection.remove();
        }
        
        const gameGrid = document.getElementById('game-grid');
        const rect = gameGrid.getBoundingClientRect();
        
        this.dragSelection = document.createElement('div');
        this.dragSelection.className = 'drag-selection';
        
        const left = Math.min(this.dragStart.x, this.dragEnd.x);
        const top = Math.min(this.dragStart.y, this.dragEnd.y);
        const width = Math.abs(this.dragEnd.x - this.dragStart.x);
        const height = Math.abs(this.dragEnd.y - this.dragStart.y);
        
        this.dragSelection.style.left = (rect.left + left) + 'px';
        this.dragSelection.style.top = (rect.top + top) + 'px';
        this.dragSelection.style.width = width + 'px';
        this.dragSelection.style.height = height + 'px';
        
        document.body.appendChild(this.dragSelection);
    }

    clearDragSelection() {
        if (this.dragSelection) {
            this.dragSelection.remove();
            this.dragSelection = null;
        }
    }

    clearSelection() {
        this.selectedApples.forEach(apple => {
            apple.element.classList.remove('selected');
        });
        this.selectedApples = [];
    }

    checkSelectionInRealTime() {
        if (this.selectedApples.length === 0) return;
        
        const sum = this.selectedApples.reduce((total, apple) => {
            return total + this.grid[apple.row][apple.col].number;
        }, 0);
        
        console.log(`현재 선택된 사과들의 합: ${sum} (사과 개수: ${this.selectedApples.length})`);
        
        if (sum === 10) {
            console.log('합이 10이 되어 사과들을 제거합니다!');
            this.score += this.selectedApples.length;
            this.removeSelectedApples();
            this.updateBestScoreIfNeeded();
            this.updateDisplay();
            // 드래그 종료
            this.isDragging = false;
            this.clearDragSelection();
            // 성공 효과
            this.showSuccessEffect();
            // 성공 효과음
            this.playSuccessSound();
        }
    }

    checkSelection() {
        if (this.selectedApples.length === 0) return;
        
        const sum = this.selectedApples.reduce((total, apple) => {
            return total + this.grid[apple.row][apple.col].number;
        }, 0);
        
        if (sum === 10) {
            this.score += this.selectedApples.length;
            this.removeSelectedApples();
            this.updateBestScoreIfNeeded();
            this.updateDisplay();
        } else {
            this.clearSelection();
        }
    }

    removeSelectedApples() {
        this.selectedApples.forEach(apple => {
            this.grid[apple.row][apple.col].isRemoved = true;
            apple.element.classList.add('removed');
        });
        this.selectedApples = [];
    }

    showSuccessEffect() {
        // 성공 시 시각적 효과
        const gameArea = document.querySelector('.game-area');
        const effect = document.createElement('div');
        effect.style.cssText = `
            position: absolute;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            font-size: 48px;
            font-weight: bold;
            color: #4CAF50;
            text-shadow: 0 0 10px rgba(76, 175, 80, 0.8);
            z-index: 1000;
            pointer-events: none;
            animation: successPulse 1s ease-out forwards;
        `;
        effect.textContent = '+10!';
        gameArea.appendChild(effect);
        
        // 1초 후 효과 제거
        setTimeout(() => {
            if (effect.parentNode) {
                effect.parentNode.removeChild(effect);
            }
        }, 1000);
    }

    startTimer() {
        this.timerInterval = setInterval(() => {
            if (!this.isGameActive) return;
            
            this.timeLeft--;
            this.updateDisplay();
            
            if (this.timeLeft <= 0) {
                this.endGame();
            }
        }, 1000);
    }

    endGame() {
        this.isGameActive = false;
        clearInterval(this.timerInterval);
        this.stopBGM();
        this.updateBestScoreIfNeeded();
        this.showGameOverModal();
    }

    showGameOverModal() {
        document.getElementById('final-score').textContent = this.score;
        document.getElementById('game-over-modal').classList.remove('hidden');
    }

    hideGameOverModal() {
        document.getElementById('game-over-modal').classList.add('hidden');
    }

    updateDisplay() {
        document.getElementById('score').textContent = this.score;
        document.getElementById('timer').textContent = this.timeLeft;
        document.getElementById('status').textContent = this.isGameActive ? 'playing' : 'ended';
        const bestScoreEl = document.getElementById('best-score');
        if (bestScoreEl) bestScoreEl.textContent = this.bestScore;
        
        // 타이머 바 높이 업데이트 (60초 기준)
        const timerBar = document.getElementById('timer-bar');
        const percentage = (this.timeLeft / 60) * 100;
        timerBar.style.height = percentage + '%';
        
        // 타이머 바 색상 변경
        timerBar.classList.remove('warning', 'danger');
        
        if (this.timeLeft <= 10) {
            timerBar.classList.add('danger');
        } else if (this.timeLeft <= 30) {
            timerBar.classList.add('warning');
        }
    }

    resetGame() {
        this.score = 0;
        this.timeLeft = 60;
        this.isGameActive = true;
        this.selectedApples = [];
        this.clearSelection();
        
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
        }
        
        this.initializeGame();
    }

    loadBestScore() {
        try {
            const saved = localStorage.getItem('apple_best_score');
            this.bestScore = saved ? parseInt(saved, 10) : 0;
        } catch (e) {
            this.bestScore = 0;
        }
    }

    updateBestScoreIfNeeded() {
        if (this.score > this.bestScore) {
            this.bestScore = this.score;
            try {
                localStorage.setItem('apple_best_score', String(this.bestScore));
            } catch (e) {
                // ignore storage errors
            }
        }
    }
}

// 게임 시작
document.addEventListener('DOMContentLoaded', () => {
    new ApplePuzzleGame();
});
