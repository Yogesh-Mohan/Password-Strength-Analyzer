// =========================================================================
// STATE & DOM ELEMENTS
// =========================================================================
const DOM = {
    themeBtn: document.getElementById('theme-toggle'),
    sunIcon: document.getElementById('sun-icon'),
    moonIcon: document.getElementById('moon-icon'),
    
    pwdInput: document.getElementById('password-input'),
    toggleVisibilityBtn: document.getElementById('toggle-visibility'),
    eyeIcon: document.getElementById('eye-icon'),
    eyeOffIcon: document.getElementById('eye-off-icon'),
    
    strengthText: document.getElementById('strength-text'),
    strengthScore: document.getElementById('strength-score'),
    progressBar: document.getElementById('progress-bar'),
    
    reqItems: document.querySelectorAll('.req-item'),
    
    suggestionsCard: document.getElementById('suggestions-card'),
    suggestionsList: document.getElementById('suggestions-list'),
    
    generateBtn: document.getElementById('generate-btn'),
    cycleBtn: document.getElementById('cycle-btn'),
    generatedContainer: document.getElementById('generated-container'),
    generatedResult: document.getElementById('generated-result'),
    copyBtn: document.getElementById('copy-btn'),
    copyTooltip: document.getElementById('copy-tooltip')
};

let state = {
    generatedPasswords: [],
    currentGenIndex: 0
};

// =========================================================================
// INITIALIZATION & THEME LOGIC
// =========================================================================
function init() {
    // Theme Management
    const savedTheme = localStorage.getItem('theme');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    
    if (savedTheme === 'dark' || (!savedTheme && prefersDark)) {
        document.documentElement.setAttribute('data-theme', 'dark');
        DOM.moonIcon.classList.add('hidden');
        DOM.sunIcon.classList.remove('hidden');
    }

    // Attach Listeners
    DOM.themeBtn.addEventListener('click', toggleTheme);
    DOM.toggleVisibilityBtn.addEventListener('click', togglePasswordVisibility);
    DOM.pwdInput.addEventListener('input', (e) => handlePasswordInput(e.target.value));
    DOM.generateBtn.addEventListener('click', handleGenerate);
    DOM.cycleBtn.addEventListener('click', handleCycle);
    DOM.copyBtn.addEventListener('click', handleCopy);
}

function toggleTheme() {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    if (isDark) {
        document.documentElement.removeAttribute('data-theme');
        localStorage.setItem('theme', 'light');
        DOM.sunIcon.classList.add('hidden');
        DOM.moonIcon.classList.remove('hidden');
    } else {
        document.documentElement.setAttribute('data-theme', 'dark');
        localStorage.setItem('theme', 'dark');
        DOM.moonIcon.classList.add('hidden');
        DOM.sunIcon.classList.remove('hidden');
    }
}

function togglePasswordVisibility() {
    const isText = DOM.pwdInput.type === 'text';
    DOM.pwdInput.type = isText ? 'password' : 'text';
    
    // Toggle icons
    if (isText) {
        DOM.eyeOffIcon.classList.add('hidden');
        DOM.eyeIcon.classList.remove('hidden');
    } else {
        DOM.eyeIcon.classList.add('hidden');
        DOM.eyeOffIcon.classList.remove('hidden');
    }
}

// =========================================================================
// ANALYSIS ENGINE
// =========================================================================
function analyzePassword(password) {
    if (!password) {
        return { score: 0, strength: '', criteria: {}, suggestions: [] };
    }

    // Validation Criteria
    const criteria = {
        length: password.length >= 8,
        uppercase: /[A-Z]/.test(password),
        lowercase: /[a-z]/.test(password),
        number: /[0-9]/.test(password),
        special: /[^A-Za-z0-9]/.test(password),
        patterns: !/(123|abc|qwerty|password|admin)/i.test(password) && password.length > 0
    };

    // Calculate base score out of 100
    let score = 0;
    if (criteria.length) Math.min(score += 20 + (password.length - 8) * 2, 35); // Bonus for extra length
    if (criteria.uppercase) score += 15;
    if (criteria.lowercase) score += 15;
    if (criteria.number) score += 15;
    if (criteria.special) score += 20;

    // Penalty for bad patterns (cap at 0)
    if (!criteria.patterns && password.length > 4) {
        score -= 20;
    }

    // Ensure within bounds
    score = Math.max(0, Math.min(100, Math.floor(score)));

    // Categorize
    let strength = 'Weak';
    if (score >= 80) strength = 'Strong';
    else if (score >= 40) strength = 'Medium';

    // Generate Dynamic Suggestions
    const suggestions = [];
    if (!criteria.length) suggestions.push("Extend length to at least 8 characters.");
    if (!criteria.uppercase) suggestions.push("Include an uppercase letter.");
    if (!criteria.lowercase) suggestions.push("Include a lowercase letter.");
    if (!criteria.number) suggestions.push("Add at least one number.");
    if (!criteria.special) suggestions.push("Mix in special symbols (e.g., @, #, $).");
    if (!criteria.patterns && password.length > 3) suggestions.push("Avoid predictable sequences (e.g., '123', 'qwerty').");

    return { score, strength, criteria, suggestions };
}

function handlePasswordInput(val) {
    const analysis = analyzePassword(val);
    updateUI(analysis, val.length === 0);
}

// =========================================================================
// UI UPDATES
// =========================================================================
function updateUI(analysis, isEmpty) {
    // 1. Checklist Updates
    DOM.reqItems.forEach(item => {
        const reqName = item.getAttribute('data-req');
        const iconSpan = item.querySelector('.icon');
        
        if (isEmpty) {
            item.classList.remove('met');
            iconSpan.textContent = '✗';
        } else if (analysis.criteria[reqName]) {
            item.classList.add('met');
            iconSpan.textContent = '✓';
        } else {
            item.classList.remove('met');
            iconSpan.textContent = '✗';
        }
    });

    // 2. Bar, Score & Badge Updates
    if (isEmpty) {
        DOM.progressBar.style.width = '0%';
        DOM.progressBar.style.backgroundColor = 'var(--default-status)';
        DOM.strengthScore.textContent = '0%';
        
        DOM.strengthText.textContent = 'Waiting..';
        DOM.strengthText.className = 'badge default';
        
        DOM.suggestionsCard.classList.add('hidden');
        return;
    }

    DOM.progressBar.style.width = `${analysis.score}%`;
    DOM.strengthScore.textContent = `${analysis.score}%`;
    DOM.strengthText.textContent = analysis.strength;
    DOM.strengthText.className = `badge ${analysis.strength.toLowerCase()}`;

    // Update color variables manually on style via JS mapped to badge class css logic
    DOM.progressBar.className = 'progress-bar'; // reset
    if (analysis.strength === 'Weak') {
        DOM.progressBar.style.backgroundColor = 'var(--weak)';
        DOM.progressBar.classList.add('glow-weak');
    } else if (analysis.strength === 'Medium') {
        DOM.progressBar.style.backgroundColor = 'var(--medium)';
        DOM.progressBar.classList.add('glow-medium');
    } else if (analysis.strength === 'Strong') {
        DOM.progressBar.style.backgroundColor = 'var(--strong)';
        DOM.progressBar.classList.add('glow-strong');
    }

    // 3. Suggestions Panel
    if (analysis.suggestions.length > 0 && analysis.score < 100) {
        DOM.suggestionsList.innerHTML = analysis.suggestions.map(s => `<li>${s}</li>`).join('');
        DOM.suggestionsCard.classList.remove('hidden');
    } else {
        DOM.suggestionsCard.classList.add('hidden');
    }
}

// =========================================================================
// PASSWORD GENERATOR (Cycling Logic)
// =========================================================================
function generateSecurePassword(length = 16) {
    const upper = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const lower = 'abcdefghijklmnopqrstuvwxyz';
    const numbers = '0123456789';
    const symbols = '!@#$%^&*_+~?';
    const all = upper + lower + numbers + symbols;
    
    // Ensure at least one of each initially
    let pwd = [
        upper[Math.floor(Math.random() * upper.length)],
        lower[Math.floor(Math.random() * lower.length)],
        numbers[Math.floor(Math.random() * numbers.length)],
        symbols[Math.floor(Math.random() * symbols.length)]
    ];
    
    // Fill the rest randomly
    for (let i = pwd.length; i < length; i++) {
        pwd.push(all[Math.floor(Math.random() * all.length)]);
    }
    
    // Shuffle array (Fisher-Yates)
    for (let i = pwd.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pwd[i], pwd[j]] = [pwd[j], pwd[i]];
    }
    
    return pwd.join('');
}

function handleGenerate() {
    // Generate 5 alternatives
    state.generatedPasswords = [];
    for (let i = 0; i < 5; i++) {
        state.generatedPasswords.push(generateSecurePassword());
    }
    state.currentGenIndex = 0;
    
    displayCurrentGenerated();
    
    // Update UI elements
    DOM.generatedContainer.classList.remove('hidden');
    DOM.cycleBtn.disabled = false;
    
    // Also inject it into the main input to test strength instantly
    DOM.pwdInput.value = state.generatedPasswords[0];
    handlePasswordInput(DOM.pwdInput.value);
}

function handleCycle() {
    if (state.generatedPasswords.length === 0) return;
    state.currentGenIndex = (state.currentGenIndex + 1) % state.generatedPasswords.length;
    displayCurrentGenerated();
    
    // Inject to main input
    DOM.pwdInput.value = state.generatedPasswords[state.currentGenIndex];
    handlePasswordInput(DOM.pwdInput.value);
}

function displayCurrentGenerated() {
    DOM.generatedResult.textContent = state.generatedPasswords[state.currentGenIndex];
    // Reset tooltip text if changed
    DOM.copyTooltip.textContent = 'Copy';
}

async function handleCopy() {
    const textToCopy = DOM.generatedResult.textContent;
    if (!textToCopy || textToCopy === '...') return;
    
    try {
        await navigator.clipboard.writeText(textToCopy);
        DOM.copyTooltip.textContent = 'Copied!';
        setTimeout(() => {
            if (DOM.copyTooltip.textContent === 'Copied!') {
                DOM.copyTooltip.textContent = 'Copy';
            }
        }, 2000);
    } catch (err) {
        DOM.copyTooltip.textContent = 'Failed to copy';
    }
}

// Bootstrap
document.addEventListener('DOMContentLoaded', init);