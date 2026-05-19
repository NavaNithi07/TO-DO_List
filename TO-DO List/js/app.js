/**
 * Taskflow - Modern Task Management Application
 * Core Logic and State Management
 */

// State
let tasks = [];
let currentFilter = 'all';

// DOM Elements
const taskForm = document.getElementById('task-form');
const taskInput = document.getElementById('task-input');
const submitBtn = taskForm.querySelector('button[type="submit"]');
const taskList = document.getElementById('task-list');
const emptyState = document.getElementById('empty-state');
const taskCountEl = document.getElementById('task-count');
const filtersContainer = document.getElementById('filters');
const clearCompletedBtn = document.getElementById('clear-completed');
const themeToggleBtn = document.getElementById('theme-toggle');
const toastContainer = document.getElementById('toast-container');
const editTemplate = document.getElementById('edit-template');

// Icons (SVG strings for JS injection)
const icons = {
    edit: `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>`,
    delete: `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>`
};

// Initialize Application
function init() {
    loadTasks();
    loadTheme();
    setupEventListeners();
    renderTasks();
}

// --------------------------------------------------------
// State & LocalStorage Management
// --------------------------------------------------------

function loadTasks() {
    const savedTasks = localStorage.getItem('taskflow_tasks');
    if (savedTasks) {
        try {
            tasks = JSON.parse(savedTasks);
        } catch (e) {
            console.error("Error parsing tasks from local storage", e);
            tasks = [];
        }
    }
}

function saveTasks() {
    localStorage.setItem('taskflow_tasks', JSON.stringify(tasks));
}

// --------------------------------------------------------
// DOM Updates & Rendering
// --------------------------------------------------------

function renderTasks() {
    // Determine which tasks to show based on filter
    let filteredTasks = tasks;
    if (currentFilter === 'active') {
        filteredTasks = tasks.filter(task => !task.completed);
    } else if (currentFilter === 'completed') {
        filteredTasks = tasks.filter(task => task.completed);
    }

    // Clear current list without causing reflows if preserving existing nodes was better, 
    // but for simplicity and reliability, string literal reconstruction is very fast.
    taskList.innerHTML = '';

    if (filteredTasks.length === 0) {
        emptyState.classList.remove('hidden');
    } else {
        emptyState.classList.add('hidden');
        
        // Use a document fragment for efficient appending
        const fragment = document.createDocumentFragment();
        
        filteredTasks.forEach(task => {
            const li = document.createElement('li');
            li.className = `task-item ${task.completed ? 'completed' : ''}`;
            li.dataset.id = task.id;
            
            li.innerHTML = `
                <div class="task-content">
                    <input type="checkbox" class="task-checkbox" aria-label="Toggle task completion" ${task.completed ? 'checked' : ''}>
                    <span class="task-text">${escapeHTML(task.text)}</span>
                </div>
                <div class="task-actions">
                    <button class="icon-btn btn-edit" aria-label="Edit Task" title="Edit">
                        ${icons.edit}
                    </button>
                    <button class="icon-btn btn-delete" aria-label="Delete Task" title="Delete">
                        ${icons.delete}
                    </button>
                </div>
            `;
            fragment.appendChild(li);
        });
        
        taskList.appendChild(fragment);
    }

    updateStats();
}

function updateStats() {
    const activeTasks = tasks.filter(t => !t.completed).length;
    taskCountEl.textContent = `${activeTasks} task${activeTasks !== 1 ? 's' : ''} remaining`;
    
    const completedTasks = tasks.filter(t => t.completed).length;
    if (completedTasks > 0) {
        clearCompletedBtn.classList.remove('hidden');
    } else {
        clearCompletedBtn.classList.add('hidden');
    }
}

// --------------------------------------------------------
// Task Operations (CRUD)
// --------------------------------------------------------

function addTask(text) {
    const newTask = {
        id: Date.now().toString(),
        text: text.trim(),
        completed: false
    };
    
    tasks.unshift(newTask);
    saveTasks();
    
    // Switch to 'all' or 'active' filter if in 'completed' to see the new task
    if (currentFilter === 'completed') {
        setFilter('all');
    } else {
        renderTasks();
    }
    
    showToast('Task added successfully', 'success');
}

function toggleTask(id, listItemElement) {
    const taskIndex = tasks.findIndex(t => t.id === id);
    if (taskIndex > -1) {
        tasks[taskIndex].completed = !tasks[taskIndex].completed;
        saveTasks();
        
        const isCompleted = tasks[taskIndex].completed;
        
        // If we want instant visual feedback without full rerender (efficient DOM update)
        if (currentFilter === 'all') {
            if (isCompleted) {
                listItemElement.classList.add('completed');
                listItemElement.querySelector('.task-checkbox').checked = true;
            } else {
                listItemElement.classList.remove('completed');
                listItemElement.querySelector('.task-checkbox').checked = false;
            }
            updateStats();
        } else {
            // Animating removal if it doesn't match filter
            listItemElement.classList.add('removing');
            setTimeout(() => {
                renderTasks();
            }, 200);
        }
    }
}

function deleteTask(id, listItemElement) {
    listItemElement.classList.add('removing');
    
    // Wait for animation to finish
    setTimeout(() => {
        tasks = tasks.filter(t => t.id !== id);
        saveTasks();
        renderTasks();
        showToast('Task deleted', 'info');
    }, 200);
}

function clearCompleted() {
    const completedTasks = tasks.filter(t => t.completed);
    if (completedTasks.length === 0) return;
    
    tasks = tasks.filter(t => !t.completed);
    saveTasks();
    renderTasks();
    showToast(`Cleared ${completedTasks.length} completed tasks`, 'info');
}

// --------------------------------------------------------
// Edit Mode Handling
// --------------------------------------------------------

function startEditing(id, listItemElement) {
    const task = tasks.find(t => t.id === id);
    if (!task) return;
    
    // Prepare the edit form from template
    const templateContent = editTemplate.content.cloneNode(true);
    const editForm = templateContent.querySelector('form');
    const input = templateContent.querySelector('input');
    
    input.value = task.text;
    
    // Store current exact HTML to restore if cancelled
    const originalHTML = listItemElement.innerHTML;
    
    // Replace content
    listItemElement.innerHTML = '';
    listItemElement.appendChild(templateContent);
    listItemElement.classList.add('is-editing');
    
    input.focus();
    // move cursor to end of text
    input.setSelectionRange(input.value.length, input.value.length);
    
    // Handle Save
    editForm.addEventListener('submit', (e) => {
        e.preventDefault();
        saveEdit(id, input.value, listItemElement);
    });
    
    // Handle Cancel via Button
    const cancelBtn = editForm.querySelector('.cancel-btn');
    cancelBtn.addEventListener('click', () => {
        cancelEdit(listItemElement, originalHTML);
    });
    
    // Handle Cancel via Escape Key
    input.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            cancelEdit(listItemElement, originalHTML);
        }
    });

    // Handle Cancel on Blur (click outside)
    // Need a slight delay to allow form submission/button clicks to process first
    input.addEventListener('blur', (e) => {
        setTimeout(() => {
            if (listItemElement.classList.contains('is-editing')) {
                // Determine if we should save or cancel on blur based on active element
                saveEdit(id, input.value, listItemElement);
            }
        }, 150);
    });
}

function saveEdit(id, newText, listItemElement) {
    if (!listItemElement.classList.contains('is-editing')) return;
    
    const trimmed = newText.trim();
    if (trimmed === '') {
        showToast('Task cannot be empty', 'danger');
        return;
    }
    
    const taskIndex = tasks.findIndex(t => t.id === id);
    if (taskIndex > -1 && tasks[taskIndex].text !== trimmed) {
        tasks[taskIndex].text = trimmed;
        saveTasks();
        showToast('Task updated', 'success');
    }
    
    listItemElement.classList.remove('is-editing');
    renderTasks(); // Re-render to restore normal view
}

function cancelEdit(listItemElement, originalHTML) {
    if (!listItemElement.classList.contains('is-editing')) return;
    listItemElement.classList.remove('is-editing');
    listItemElement.innerHTML = originalHTML;
}


// --------------------------------------------------------
// Filter Handling
// --------------------------------------------------------

function setFilter(filter) {
    currentFilter = filter;
    
    // Update active class on buttons
    document.querySelectorAll('.filter-btn').forEach(btn => {
        if (btn.dataset.filter === filter) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });
    
    renderTasks();
}

// --------------------------------------------------------
// Event Listeners & Delegation
// --------------------------------------------------------

function setupEventListeners() {
    // Input validation & submit button state
    taskInput.addEventListener('input', () => {
        submitBtn.disabled = taskInput.value.trim() === '';
    });
    
    // Form Submission
    taskForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const text = taskInput.value;
        if (text.trim()) {
            addTask(text);
            taskInput.value = '';
            submitBtn.disabled = true;
        }
    });
    
    // Event Delegation for Task List
    taskList.addEventListener('click', (e) => {
        // Find the closest task item
        const listItem = e.target.closest('.task-item');
        if (!listItem) return;
        
        const id = listItem.dataset.id;
        
        // Handle Checkbox toggle
        if (e.target.matches('.task-checkbox')) {
            toggleTask(id, listItem);
            return;
        }
        
        // Handle Delete Button
        const deleteBtn = e.target.closest('.btn-delete');
        if (deleteBtn) {
            deleteTask(id, listItem);
            return;
        }
        
        // Handle Edit Button
        const editBtn = e.target.closest('.btn-edit');
        if (editBtn) {
            startEditing(id, listItem);
            return;
        }
    });
    
    // Filter Buttons
    filtersContainer.addEventListener('click', (e) => {
        if (e.target.matches('.filter-btn')) {
            setFilter(e.target.dataset.filter);
        }
    });
    
    // Clear Completed
    clearCompletedBtn.addEventListener('click', clearCompleted);
    
    // Theme Toggle
    themeToggleBtn.addEventListener('click', toggleTheme);
}

// --------------------------------------------------------
// Theme Management (Dark/Light mode)
// --------------------------------------------------------

function loadTheme() {
    const savedTheme = localStorage.getItem('taskflow_theme');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    
    if (savedTheme === 'dark' || (!savedTheme && prefersDark)) {
        document.body.classList.add('dark-theme');
        updateThemeIcons(true);
    } else {
        updateThemeIcons(false);
    }
}

function toggleTheme() {
    const isDark = document.body.classList.toggle('dark-theme');
    localStorage.setItem('taskflow_theme', isDark ? 'dark' : 'light');
    updateThemeIcons(isDark);
}

function updateThemeIcons(isDark) {
    const moon = document.getElementById('moon-icon');
    const sun = document.getElementById('sun-icon');
    
    if (isDark) {
        moon.classList.add('hidden');
        sun.classList.remove('hidden');
    } else {
        sun.classList.add('hidden');
        moon.classList.remove('hidden');
    }
}

// --------------------------------------------------------
// Toast Notifications
// --------------------------------------------------------

function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    // Icons based on type
    let icon = '';
    if (type === 'success') {
        icon = `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>`;
    } else if (type === 'danger') {
        icon = `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>`;
    } else {
        icon = `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>`;
    }
    
    toast.innerHTML = `
        ${icon}
        <span>${escapeHTML(message)}</span>
    `;
    
    toastContainer.appendChild(toast);
    
    // Remove toast after 3 seconds
    setTimeout(() => {
        toast.classList.add('removing');
        toast.addEventListener('animationend', () => {
            toast.remove();
        });
    }, 3000);
}

// --------------------------------------------------------
// Utilities
// --------------------------------------------------------

function escapeHTML(str) {
    const p = document.createElement('p');
    p.appendChild(document.createTextNode(str));
    return p.innerHTML;
}

// Run application
document.addEventListener('DOMContentLoaded', init);
