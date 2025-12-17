// Quiz state
let currentQuestion = 0;
let answers = {};
let shuffledQuestions = [];
let timeRemaining = 120 * 60;
let timerInterval = null;
let isStudyMode = false;
let checkedQuestions = new Set();

// Shuffle array
function shuffleArray(array) {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
}

// Shuffle options for a question and update correct answers accordingly
function shuffleQuestionOptions(question) {
    const originalOptions = question.options;
    const originalCorrectAnswers = question.correctAnswers;
    
    // Create array of {option, originalIndex}
    const optionsWithIndex = originalOptions.map((opt, idx) => ({
        option: opt,
        originalIndex: idx
    }));
    
    // Shuffle the options
    const shuffledOptions = shuffleArray(optionsWithIndex);
    
    // Map old correct indices to new indices
    const newCorrectAnswers = originalCorrectAnswers.map(oldIdx => {
        return shuffledOptions.findIndex(item => item.originalIndex === oldIdx);
    });
    
    return {
        ...question,
        options: shuffledOptions.map(item => item.option),
        correctAnswers: newCorrectAnswers
    };
}

// Start quiz
function startQuiz(studyMode = false) {
    isStudyMode = studyMode;
    // Shuffle questions AND shuffle options within each question
    shuffledQuestions = shuffleArray(questions).map(q => shuffleQuestionOptions(q));
    answers = {};
    currentQuestion = 0;
    checkedQuestions = new Set();
    
    document.getElementById('start-screen').classList.add('hidden');
    document.getElementById('quiz-screen').classList.remove('hidden');
    document.getElementById('results-screen').classList.add('hidden');
    document.getElementById('review-screen').classList.add('hidden');

    if (!studyMode) {
        timeRemaining = 120 * 60;
        startTimer();
        document.getElementById('timer').style.display = 'flex';
    } else {
        document.getElementById('timer').style.display = 'none';
    }

    renderQuestionNav();
    renderQuestion();
}

// Timer
function startTimer() {
    timerInterval = setInterval(() => {
        timeRemaining--;
        updateTimerDisplay();
        if (timeRemaining <= 0) {
            clearInterval(timerInterval);
            finishQuiz();
        }
    }, 1000);
}

function updateTimerDisplay() {
    const minutes = Math.floor(timeRemaining / 60);
    const seconds = timeRemaining % 60;
    document.getElementById('time-display').textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    document.getElementById('timer').classList.toggle('warning', timeRemaining <= 300);
}

// Render question
function renderQuestion() {
    const q = shuffledQuestions[currentQuestion];
    
    document.getElementById('current-q').textContent = currentQuestion + 1;
    document.getElementById('q-number').textContent = `Câu ${currentQuestion + 1}`;
    document.getElementById('q-category').textContent = q.category;
    document.getElementById('answers-hint').textContent = `Chọn ${q.answerCount} đáp án`;
    document.getElementById('question-text').textContent = q.question;
    document.getElementById('progress-fill').style.width = `${((currentQuestion + 1) / shuffledQuestions.length) * 100}%`;
    
    const optionsList = document.getElementById('options-list');
    optionsList.innerHTML = '';
    
    const letters = ['A', 'B', 'C', 'D', 'E'];
    const isChecked = checkedQuestions.has(currentQuestion);
    
    q.options.forEach((option, index) => {
        const optionEl = document.createElement('div');
        optionEl.className = 'option';
        
        const isSelected = answers[currentQuestion]?.includes(index);
        const isCorrect = q.correctAnswers.includes(index);
        
        if (isSelected) optionEl.classList.add('selected');
        if (isChecked) {
            optionEl.classList.add('disabled');
            if (isCorrect) optionEl.classList.add('correct');
            else if (isSelected) optionEl.classList.add('incorrect');
        }
        
        optionEl.innerHTML = `<div class="option-marker">${letters[index]}</div><div class="option-text">${option}</div>`;
        if (!isChecked) optionEl.addEventListener('click', () => selectOption(index));
        optionsList.appendChild(optionEl);
    });
    
    const explanationEl = document.getElementById('explanation');
    if (isChecked) {
        explanationEl.classList.remove('hidden');
        document.getElementById('explanation-text').textContent = q.explanation;
    } else {
        explanationEl.classList.add('hidden');
    }
    
    document.getElementById('prev-btn').disabled = currentQuestion === 0;
    document.getElementById('check-btn').disabled = isChecked || !answers[currentQuestion]?.length;
    document.getElementById('next-btn').textContent = currentQuestion === shuffledQuestions.length - 1 ? 'Nộp bài' : 'Câu tiếp →';
    
    updateStats();
    updateQuestionNav();
}

// Select option
function selectOption(index) {
    const q = shuffledQuestions[currentQuestion];
    if (!answers[currentQuestion]) answers[currentQuestion] = [];
    
    const idx = answers[currentQuestion].indexOf(index);
    if (idx > -1) {
        answers[currentQuestion].splice(idx, 1);
    } else {
        if (answers[currentQuestion].length < q.answerCount) {
            answers[currentQuestion].push(index);
        } else {
            answers[currentQuestion].shift();
            answers[currentQuestion].push(index);
        }
    }
    renderQuestion();
}

// Check answer
function checkAnswer() {
    checkedQuestions.add(currentQuestion);
    renderQuestion();
    updateQuestionNav();
}

// Navigation
function prevQuestion() {
    if (currentQuestion > 0) { currentQuestion--; renderQuestion(); }
}

function nextQuestion() {
    if (currentQuestion < shuffledQuestions.length - 1) { currentQuestion++; renderQuestion(); }
    else finishQuiz();
}

function goToQuestion(index) {
    currentQuestion = index;
    renderQuestion();
}

// Update stats
function updateStats() {
    let correct = 0, incorrect = 0;
    shuffledQuestions.forEach((q, i) => {
        if (checkedQuestions.has(i)) {
            const userAnswers = answers[i] || [];
            if (arraysEqual(userAnswers.sort(), [...q.correctAnswers].sort())) correct++;
            else incorrect++;
        }
    });
    document.getElementById('correct-count').textContent = correct;
    document.getElementById('incorrect-count').textContent = incorrect;
    document.getElementById('unanswered-count').textContent = shuffledQuestions.length - correct - incorrect;
}

// Render question nav
function renderQuestionNav() {
    const nav = document.getElementById('question-nav');
    nav.innerHTML = '';
    shuffledQuestions.forEach((q, i) => {
        const btn = document.createElement('button');
        btn.className = 'q-nav-btn';
        btn.textContent = i + 1;
        btn.addEventListener('click', () => goToQuestion(i));
        nav.appendChild(btn);
    });
}

// Update question nav
function updateQuestionNav() {
    document.querySelectorAll('.q-nav-btn').forEach((btn, i) => {
        btn.className = 'q-nav-btn';
        if (i === currentQuestion) btn.classList.add('current');
        else if (checkedQuestions.has(i)) {
            const q = shuffledQuestions[i];
            const isCorrect = arraysEqual((answers[i] || []).sort(), [...q.correctAnswers].sort());
            btn.classList.add(isCorrect ? 'correct' : 'incorrect');
        } else if (answers[i]?.length) btn.classList.add('answered');
    });
}

// Finish quiz
function finishQuiz() {
    if (timerInterval) clearInterval(timerInterval);
    shuffledQuestions.forEach((q, i) => { if (!checkedQuestions.has(i)) checkedQuestions.add(i); });
    showResults();
}

// Show results
function showResults() {
    document.getElementById('quiz-screen').classList.add('hidden');
    document.getElementById('review-screen').classList.add('hidden');
    document.getElementById('results-screen').classList.remove('hidden');
    
    let correct = 0;
    shuffledQuestions.forEach((q, i) => {
        if (arraysEqual((answers[i] || []).sort(), [...q.correctAnswers].sort())) correct++;
    });
    
    const percentage = Math.round((correct / shuffledQuestions.length) * 100);
    const passed = correct >= 51;
    
    document.getElementById('results-icon').textContent = passed ? '🎉' : '😔';
    document.getElementById('results-title').textContent = passed ? 'Chúc mừng! Bạn đã đậu!' : 'Chưa đạt. Cố gắng thêm!';
    document.getElementById('results-title').className = `results-title ${passed ? 'pass' : 'fail'}`;
    document.getElementById('results-score').textContent = `${percentage}%`;
    document.getElementById('final-correct').textContent = correct;
    document.getElementById('final-incorrect').textContent = shuffledQuestions.length - correct;
    document.getElementById('final-total').textContent = shuffledQuestions.length;
}

// Review answers
function reviewAnswers() {
    document.getElementById('results-screen').classList.add('hidden');
    document.getElementById('review-screen').classList.remove('hidden');
    
    const reviewList = document.getElementById('review-list');
    reviewList.innerHTML = '';
    
    shuffledQuestions.forEach((q, i) => {
        const isCorrect = arraysEqual((answers[i] || []).sort(), [...q.correctAnswers].sort());
        const item = document.createElement('div');
        item.className = 'review-item';
        item.innerHTML = `<div class="status-icon ${isCorrect ? 'correct' : 'incorrect'}">${isCorrect ? '✓' : '✗'}</div><div class="q-text">Câu ${i + 1}: ${q.question.substring(0, 60)}...</div>`;
        item.addEventListener('click', () => {
            document.getElementById('review-screen').classList.add('hidden');
            document.getElementById('quiz-screen').classList.remove('hidden');
            currentQuestion = i;
            renderQuestion();
        });
        reviewList.appendChild(item);
    });
}

// Restart quiz
function restartQuiz() {
    if (timerInterval) clearInterval(timerInterval);
    document.getElementById('results-screen').classList.add('hidden');
    document.getElementById('review-screen').classList.add('hidden');
    document.getElementById('quiz-screen').classList.add('hidden');
    document.getElementById('start-screen').classList.remove('hidden');
}

// Helper function
function arraysEqual(a, b) {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
    return true;
}

// Keyboard navigation
document.addEventListener('keydown', (e) => {
    if (document.getElementById('quiz-screen').classList.contains('hidden')) return;
    if (e.key === 'ArrowLeft') prevQuestion();
    if (e.key === 'ArrowRight') nextQuestion();
    if (e.key === 'Enter' && !checkedQuestions.has(currentQuestion) && answers[currentQuestion]?.length) checkAnswer();
    const keyNum = parseInt(e.key);
    if (keyNum >= 1 && keyNum <= 5 && keyNum - 1 < shuffledQuestions[currentQuestion].options.length && !checkedQuestions.has(currentQuestion)) {
        selectOption(keyNum - 1);
    }
});
