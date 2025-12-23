document.addEventListener('DOMContentLoaded', function() {
    // Check if we're in admin page
    if (document.getElementById('admin-login')) {
        initializeAdmin();
    }
});

function initializeAdmin() {
    const adminLoginForm = document.getElementById('adminLoginForm');
    const backToQuizBtn = document.getElementById('back-to-quiz');
    
    adminLoginForm.addEventListener('submit', loginAdmin);
    backToQuizBtn.addEventListener('click', () => {
        window.location.href = '/';
    });
    
    // Initialize tabs
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', switchTab);
    });
}

async function loginAdmin(e) {
    e.preventDefault();
    const password = document.getElementById('password').value;
    
    const response = await fetch('/api/validate_admin', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ password })
    });
    
    const result = await response.json();
    
    if (result.success) {
        document.getElementById('admin-login').style.display = 'none';
        document.getElementById('admin-dashboard').style.display = 'block';
        
        // Load initial data
        loadAllQuestions();
        loadParticipants();
        loadParticipantsForCertificates();
    } else {
        alert('Invalid password!');
    }
}

function switchTab(e) {
    const tab = e.currentTarget.dataset.tab;
    
    // Update active tab button
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    e.currentTarget.classList.add('active');
    
    // Show active tab content
    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.remove('active');
    });
    document.getElementById(`${tab}-tab`).classList.add('active');
}

async function loadAllQuestions() {
    const response = await fetch('/api/all_questions');
    const questions = await response.json();
    
    const questionsList = document.getElementById('questions-list');
    questionsList.innerHTML = '';
    
    for (const [category, categoryQuestions] of Object.entries(questions)) {
        const categoryHeader = document.createElement('h3');
        categoryHeader.textContent = category.toUpperCase();
        questionsList.appendChild(categoryHeader);
        
        categoryQuestions.forEach(question => {
            const questionItem = document.createElement('div');
            questionItem.className = 'question-item';
            questionItem.innerHTML = `
                <div>
                    <strong>${question.question}</strong><br>
                    <small>Category: ${question.category}</small>
                </div>
                <div class="question-actions">
                    <button class="btn btn-small" onclick="editQuestion('${category}', '${question.id}')">Edit</button>
                    <button class="btn btn-small btn-secondary" onclick="deleteQuestion('${category}', '${question.id}')">Delete</button>
                </div>
            `;
            questionsList.appendChild(questionItem);
        });
    }
    
    // Add event listener for add question button
    document.getElementById('add-question-btn').onclick = () => {
        showQuestionModal();
    };
}

function showQuestionModal(question = null) {
    const modal = document.getElementById('question-modal');
    const title = document.getElementById('modal-title');
    const form = document.getElementById('question-form');
    
    if (question) {
        // Edit mode
        title.textContent = 'Edit Question';
        document.getElementById('question-id').value = question.id;
        document.getElementById('question-text').value = question.question;
        document.getElementById('question-category').value = question.category;
        document.getElementById('correct-answer').value = question.correct;
        
        // Set options
        const optionInputs = document.querySelectorAll('.option-input');
        optionInputs.forEach((input, index) => {
            input.value = question.options[index] || '';
        });
    } else {
        // Add mode
        title.textContent = 'Add New Question';
        form.reset();
    }
    
    modal.style.display = 'block';
    
    // Add event listeners
    document.getElementById('cancel-modal').onclick = () => {
        modal.style.display = 'none';
    };
    
    form.onsubmit = async (e) => {
        e.preventDefault();
        await saveQuestion();
    };
}

async function saveQuestion() {
    const form = document.getElementById('question-form');
    const questionId = document.getElementById('question-id').value;
    
    const questionData = {
        id: questionId || undefined,
        question: document.getElementById('question-text').value,
        category: document.getElementById('question-category').value,
        options: Array.from(document.querySelectorAll('.option-input'))
            .map(input => input.value)
            .filter(value => value.trim() !== ''),
        correct: parseInt(document.getElementById('correct-answer').value)
    };
    
    const response = await fetch('/api/add_question', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(questionData)
    });
    
    if (response.ok) {
        document.getElementById('question-modal').style.display = 'none';
        loadAllQuestions();
        alert('Question saved successfully!');
    }
}

async function editQuestion(category, questionId) {
    const response = await fetch('/api/all_questions');
    const questions = await response.json();
    
    const question = questions[category]?.find(q => q.id === questionId);
    if (question) {
        showQuestionModal(question);
    }
}

async function deleteQuestion(category, questionId) {
    if (confirm('Are you sure you want to delete this question?')) {
        const response = await fetch(`/api/delete_question/${category}/${questionId}`, {
            method: 'DELETE'
        });
        
        if (response.ok) {
            loadAllQuestions();
            alert('Question deleted successfully!');
        }
    }
}

async function loadParticipants() {
    const response = await fetch('/api/participants');
    const participants = await response.json();
    
    const participantsList = document.getElementById('participants-list');
    participantsList.innerHTML = '';
    
    participants.forEach(participant => {
        const participantItem = document.createElement('div');
        participantItem.className = 'participant-item';
        participantItem.innerHTML = `
            <h4>${participant.name}</h4>
            <p><strong>Email:</strong> ${participant.email}</p>
            <p><strong>Category:</strong> ${participant.category}</p>
            <p><strong>Score:</strong> ${participant.score} / ${participant.total}</p>
            <p><strong>Date:</strong> ${new Date(participant.date).toLocaleString()}</p>
            <p><strong>Certificate ID:</strong> ${participant.certificate_id}</p>
            <button class="btn btn-small" onclick="issueCertificate('${participant.id}')">
                Issue Certificate
            </button>
        `;
        participantsList.appendChild(participantItem);
    });
}

async function loadParticipantsForCertificates() {
    const response = await fetch('/api/participants');
    const participants = await response.json();
    
    const select = document.getElementById('participant-select');
    select.innerHTML = '<option value="">Select Participant</option>';
    
    participants.forEach(participant => {
        const option = document.createElement('option');
        option.value = participant.id;
        option.textContent = `${participant.name} - ${participant.category} (${participant.score}/${participant.total})`;
        select.appendChild(option);
    });
    
    // Add event listener for generate certificate button
    document.getElementById('generate-certificate').onclick = async () => {
        const participantId = document.getElementById('participant-select').value;
        if (participantId) {
            await issueCertificate(participantId);
        }
    };
}

async function issueCertificate(participantId) {
    const response = await fetch(`/api/generate_certificate/${participantId}`);
    const participant = await response.json();
    
    // Open certificate in new window with data
    const certWindow = window.open('/certificate', '_blank');
    
    certWindow.onload = () => {
        certWindow.document.getElementById('cert-id').textContent = participant.certificate_id;
        certWindow.document.getElementById('participant-name').textContent = participant.name;
        certWindow.document.getElementById('quiz-category').textContent = participant.category;
        certWindow.document.getElementById('quiz-score').textContent = `${participant.score}/${participant.total}`;
        certWindow.document.getElementById('completion-date').textContent = 
            new Date(participant.date).toLocaleDateString();
        certWindow.document.getElementById('participant-email').textContent = participant.email;
    };
}