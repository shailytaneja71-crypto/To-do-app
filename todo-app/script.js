"use strict";

const STORAGE_KEY = "lavenderTasks";

const elements = {
  todayDate: document.getElementById("todayDate"),
  totalCount: document.getElementById("totalCount"),
  completedCount: document.getElementById("completedCount"),
  pendingCount: document.getElementById("pendingCount"),
  taskForm: document.getElementById("taskForm"),
  taskInput: document.getElementById("taskInput"),
  priorityInput: document.getElementById("priorityInput"),
  dueDateInput: document.getElementById("dueDateInput"),
  searchInput: document.getElementById("searchInput"),
  taskList: document.getElementById("taskList"),
  emptyState: document.getElementById("emptyState"),
  emptyTitle: document.getElementById("emptyTitle"),
  emptyCopy: document.getElementById("emptyCopy"),
  visibleCount: document.getElementById("visibleCount"),
  filterButtons: document.querySelectorAll(".filter-button"),
  navButtons: document.querySelectorAll("[data-nav-filter]"),
  sidebarAddButton: document.getElementById("sidebarAddButton"),
  mobileAddButton: document.getElementById("mobileAddButton"),
  toast: document.getElementById("toast"),
};

let tasks = loadTasks();
let currentFilter = "all";
let searchTerm = "";
let editingTaskId = null;
let toastTimer = null;

function loadTasks() {
  try {
    const savedTasks = localStorage.getItem(STORAGE_KEY);
    if (!savedTasks) {
      return [];
    }

    const parsedTasks = JSON.parse(savedTasks);
    if (!Array.isArray(parsedTasks)) {
      throw new TypeError("Saved tasks are not in a valid list format.");
    }

    return parsedTasks.filter(isValidTask);
  } catch (error) {
    console.error("Could not load saved tasks.", error);
    return [];
  }
}

function isValidTask(task) {
  return (
    task &&
    typeof task.id === "string" &&
    typeof task.text === "string" &&
    typeof task.completed === "boolean" &&
    ["low", "medium", "high"].includes(task.priority) &&
    typeof task.dueDate === "string"
  );
}

function saveTasks() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch (error) {
    console.error("Could not save tasks.", error);
    showToast("Tasks could not be saved in this browser.");
  }
}

function createTaskId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;",
    };
    return entities[character];
  });
}

function formatToday() {
  const today = new Date();
  elements.todayDate.textContent = today.toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
}

function getLocalDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatDueDate(dueDate) {
  if (!dueDate) {
    return "No due date";
  }

  const date = new Date(`${dueDate}T00:00:00`);
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

function isOverdue(task) {
  return (
    !task.completed &&
    task.dueDate &&
    task.dueDate < getLocalDateString()
  );
}

function getVisibleTasks() {
  return tasks.filter((task) => {
    const matchesFilter =
      currentFilter === "all" ||
      (currentFilter === "active" && !task.completed) ||
      (currentFilter === "completed" && task.completed);
    const matchesSearch = task.text
      .toLowerCase()
      .includes(searchTerm.toLowerCase());
    return matchesFilter && matchesSearch;
  });
}

function render() {
  const completedCount = tasks.filter((task) => task.completed).length;
  elements.totalCount.textContent = tasks.length;
  elements.completedCount.textContent = completedCount;
  elements.pendingCount.textContent = tasks.length - completedCount;

  const visibleTasks = getVisibleTasks();
  elements.visibleCount.textContent = `${visibleTasks.length} ${
    visibleTasks.length === 1 ? "task" : "tasks"
  }`;

  elements.taskList.innerHTML = visibleTasks
    .map((task) => createTaskHtml(task))
    .join("");

  const hasVisibleTasks = visibleTasks.length > 0;
  elements.taskList.hidden = !hasVisibleTasks;
  elements.emptyState.hidden = hasVisibleTasks;

  if (!hasVisibleTasks) {
    if (tasks.length === 0) {
      elements.emptyTitle.textContent = "No tasks yet";
      elements.emptyCopy.textContent =
        "Add your first task above and start planning your day.";
    } else {
      elements.emptyTitle.textContent = "No matching tasks";
      elements.emptyCopy.textContent =
        "Try another search or choose a different filter.";
    }
  }

  updateFilterButtons();
}

function createTaskHtml(task) {
  if (editingTaskId === task.id) {
    return `
      <article class="task-item ${task.completed ? "completed" : ""}" data-task-id="${task.id}">
        <button class="task-check" type="button" data-action="toggle" aria-label="${task.completed ? "Mark active" : "Mark complete"}">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l4 4L19 6"/></svg>
        </button>
        <form class="edit-form" data-edit-form>
          <input type="text" name="text" value="${escapeHtml(task.text)}" maxlength="120" required aria-label="Task name" />
          <select name="priority" aria-label="Task priority">
            ${createPriorityOptions(task.priority)}
          </select>
          <input type="date" name="dueDate" value="${escapeHtml(task.dueDate)}" aria-label="Due date" />
          <button type="submit">Save</button>
          <button type="button" class="cancel-edit" data-action="cancel-edit">Cancel</button>
        </form>
      </article>
    `;
  }

  const dueDateClass = isOverdue(task) ? "overdue" : "";
  const dueDateLabel = isOverdue(task)
    ? `Overdue · ${formatDueDate(task.dueDate)}`
    : formatDueDate(task.dueDate);

  return `
    <article class="task-item ${task.completed ? "completed" : ""}" data-task-id="${task.id}">
      <button class="task-check" type="button" data-action="toggle" aria-label="${task.completed ? "Mark active" : "Mark complete"}">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l4 4L19 6"/></svg>
      </button>
      <div class="task-copy">
        <p class="task-title">${escapeHtml(task.text)}</p>
        <div class="task-meta">
          <span class="priority-badge priority-${task.priority}">${task.priority}</span>
          <span class="due-date ${dueDateClass}">${dueDateLabel}</span>
        </div>
      </div>
      <div class="task-actions">
        <button class="icon-button" type="button" data-action="edit" aria-label="Edit task">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 013 3L8 18l-4 1 1-4z"/></svg>
        </button>
        <button class="icon-button delete" type="button" data-action="delete" aria-label="Delete task">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2M6 6l1 15h10l1-15M10 10v7M14 10v7"/></svg>
        </button>
      </div>
    </article>
  `;
}

function createPriorityOptions(selectedPriority) {
  return ["low", "medium", "high"]
    .map(
      (priority) =>
        `<option value="${priority}" ${priority === selectedPriority ? "selected" : ""}>${priority.charAt(0).toUpperCase() + priority.slice(1)}</option>`
    )
    .join("");
}

function updateFilterButtons() {
  elements.filterButtons.forEach((button) => {
    const isActive = button.dataset.filter === currentFilter;
    button.classList.toggle("active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });

  elements.navButtons.forEach((button) => {
    const isActive = button.dataset.navFilter === currentFilter;
    button.classList.toggle("active", isActive);
  });
}

function addTask(event) {
  event.preventDefault();
  const text = elements.taskInput.value.trim();
  if (!text) {
    elements.taskInput.focus();
    return;
  }

  tasks.unshift({
    id: createTaskId(),
    text,
    completed: false,
    priority: elements.priorityInput.value,
    dueDate: elements.dueDateInput.value,
  });

  saveTasks();
  elements.taskForm.reset();
  elements.priorityInput.value = "medium";
  currentFilter = "all";
  searchTerm = "";
  elements.searchInput.value = "";
  render();
  showToast("Task added successfully.");
  elements.taskInput.focus();
}

function toggleTask(taskId) {
  const task = tasks.find((item) => item.id === taskId);
  if (!task) {
    return;
  }

  task.completed = !task.completed;
  saveTasks();
  render();
  showToast(task.completed ? "Task completed!" : "Task moved back to active.");
}

function deleteTask(taskId) {
  const task = tasks.find((item) => item.id === taskId);
  if (!task) {
    return;
  }

  if (!window.confirm(`Delete "${task.text}"?`)) {
    return;
  }

  tasks = tasks.filter((item) => item.id !== taskId);
  saveTasks();
  render();
  showToast("Task deleted.");
}

function saveEditedTask(event) {
  event.preventDefault();
  const form = event.target;
  const taskId = form.closest("[data-task-id]").dataset.taskId;
  const task = tasks.find((item) => item.id === taskId);
  if (!task) {
    return;
  }

  const text = form.elements.text.value.trim();
  if (!text) {
    form.elements.text.focus();
    return;
  }

  task.text = text;
  task.priority = form.elements.priority.value;
  task.dueDate = form.elements.dueDate.value;
  editingTaskId = null;
  saveTasks();
  render();
  showToast("Task updated.");
}

function setFilter(filter) {
  currentFilter = filter;
  render();
  elements.taskList.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function focusTaskForm() {
  elements.taskInput.scrollIntoView({ behavior: "smooth", block: "center" });
  window.setTimeout(() => elements.taskInput.focus(), 300);
}

function showToast(message) {
  window.clearTimeout(toastTimer);
  elements.toast.textContent = message;
  elements.toast.classList.add("show");
  toastTimer = window.setTimeout(() => {
    elements.toast.classList.remove("show");
  }, 2300);
}

elements.taskForm.addEventListener("submit", addTask);

elements.searchInput.addEventListener("input", (event) => {
  searchTerm = event.target.value.trim();
  render();
});

elements.filterButtons.forEach((button) => {
  button.addEventListener("click", () => setFilter(button.dataset.filter));
});

elements.navButtons.forEach((button) => {
  button.addEventListener("click", () => setFilter(button.dataset.navFilter));
});

elements.taskList.addEventListener("click", (event) => {
  const actionButton = event.target.closest("[data-action]");
  if (!actionButton) {
    return;
  }

  const taskItem = actionButton.closest("[data-task-id]");
  const taskId = taskItem.dataset.taskId;
  const action = actionButton.dataset.action;

  if (action === "toggle") {
    toggleTask(taskId);
  } else if (action === "delete") {
    deleteTask(taskId);
  } else if (action === "edit") {
    editingTaskId = taskId;
    render();
    const editInput = elements.taskList.querySelector(
      `[data-task-id="${taskId}"] input[name="text"]`
    );
    if (editInput) {
      editInput.focus();
      editInput.select();
    }
  } else if (action === "cancel-edit") {
    editingTaskId = null;
    render();
  }
});

elements.taskList.addEventListener("submit", (event) => {
  if (event.target.matches("[data-edit-form]")) {
    saveEditedTask(event);
  }
});

elements.sidebarAddButton.addEventListener("click", focusTaskForm);
elements.mobileAddButton.addEventListener("click", focusTaskForm);

formatToday();
render();
