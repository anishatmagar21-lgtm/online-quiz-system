let currentQuestion = 0;
let userAnswers = [];
let timer;
let timeLeft = 600; // 10 minutes in seconds
let quizQuestions = [];
let userInfo = {};

document.addEventListener('DOMContentLoaded', function() {
    const userForm = document.getElementById('userForm');
    const adminBtn = document.getElementById('admin-btn');
    
    userForm.addEventListener('submit', startQuiz);
    adminBtn.addEventListener('click', goToAdminPage);
});

async function startQuiz(e) {
    e.preventDefault();
    
    userInfo = {
        name: document.getElementById('name').value,
        email: document.getElementById('email').value,
        category: document.getElementById('category').value
    };
    
    // Load questions
    const response = await fetch(`/api/questions/${userInfo.category}`);
    quizQuestions = await response.json();
    
    if (quizQuestions.length === 0) {
        alert('No questions available for this category!');
        return;
    }
    
    // Show quiz container
    document.getElementById('user-info').style.display = 'none';
    document.getElementById('quiz-container').style.display = 'block';
    
    // Start timer
    startTimer();
    
    // Load first question
    loadQuestion();
}

function startTimer() {
    timer = setInterval(() => {
        timeLeft--;
        const minutes = Math.floor(timeLeft / 60);
        const seconds = timeLeft % 60;
        document.getElementById('timer').textContent = 
            `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
        
        if (timeLeft <= 0) {
            clearInterval(timer);
            submitQuiz();
        }
    }, 1000);
}

function loadQuestion() {
    const questionContainer = document.getElementById('question-container');
    const currentQ = quizQuestions[currentQuestion];
    
    questionContainer.innerHTML = `
        <div class="question" data-id="${currentQ.id}">
            <h3>${currentQuestion + 1}. ${currentQ.question}</h3>
            <div class="options">
                ${currentQ.options.map((option, index) => `
                    <div class="option" data-index="${index + 1}">
                        ${index + 1}. ${option}
                    </div>
                `).join('')}
            </div>
        </div>
    `;
    
    // Update question counter
    document.getElementById('question-counter').textContent = 
        `Question ${currentQuestion + 1} of ${quizQuestions.length}`;
    
    // Update navigation buttons
    document.getElementById('prev-btn').style.display = 
        currentQuestion > 0 ? 'block' : 'none';
    document.getElementById('next-btn').style.display = 
        currentQuestion < quizQuestions.length - 1 ? 'block' : 'none';
    document.getElementById('submit-btn').style.display = 
        currentQuestion === quizQuestions.length - 1 ? 'block' : 'none';
    
    // Load saved answer if exists
    const savedAnswer = userAnswers.find(a => a.question_id === currentQ.id);
    if (savedAnswer) {
        const optionDiv = questionContainer.querySelector(
            `.option[data-index="${savedAnswer.selected_option}"]`
        );
        if (optionDiv) {
            optionDiv.classList.add('selected');
        }
    }
    
    // Add event listeners to options
    document.querySelectorAll('.option').forEach(option => {
        option.addEventListener('click', selectOption);
    });
    
    // Add event listeners to navigation
    document.getElementById('prev-btn').onclick = previousQuestion;
    document.getElementById('next-btn').onclick = nextQuestion;
    document.getElementById('submit-btn').onclick = submitQuiz;
}

function selectOption(e) {
    const optionDiv = e.currentTarget;
    const questionDiv = optionDiv.closest('.question');
    const questionId = questionDiv.dataset.id;
    const selectedOption = parseInt(optionDiv.dataset.index);
    
    // Clear previous selection
    questionDiv.querySelectorAll('.option').forEach(opt => {
        opt.classList.remove('selected');
    });
    
    // Select current option
    optionDiv.classList.add('selected');
    
    // Save answer
    const existingIndex = userAnswers.findIndex(a => a.question_id === questionId);
    if (existingIndex >= 0) {
        userAnswers[existingIndex].selected_option = selectedOption;
    } else {
        userAnswers.push({
            question_id: questionId,
            selected_option: selectedOption
        });
    }
}

function previousQuestion() {
    if (currentQuestion > 0) {
        currentQuestion--;
        loadQuestion();
    }
}

function nextQuestion() {
    if (currentQuestion < quizQuestions.length - 1) {
        currentQuestion++;
        loadQuestion();
    }
}

async function submitQuiz() {
    clearInterval(timer);
    
    // Submit quiz data to server
    const quizData = {
        ...userInfo,
        answers: userAnswers
    };
    
    const response = await fetch('/api/submit_quiz', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(quizData)
    });
    
    const result = await response.json();
    
    // Show results
    document.getElementById('quiz-container').style.display = 'none';
    const resultContainer = document.getElementById('result-container');
    resultContainer.style.display = 'block';
    
    document.getElementById('result-details').innerHTML = `
        <div class="result-card">
            <h3>Quiz Results</h3>
            <p><strong>Name:</strong> ${result.name}</p>
            <p><strong>Category:</strong> ${result.category}</p>
            <p><strong>Score:</strong> ${result.score} / ${result.total}</p>
            <p><strong>Percentage:</strong> ${Math.round((result.score / result.total) * 100)}%</p>
            <p><strong>Certificate ID:</strong> ${result.certificate_id}</p>
            <p><strong>Date:</strong> ${new Date(result.date).toLocaleDateString()}</p>
        </div>
    `;
}

function goToAdminPage() {
    window.location.href = '/admin';
}