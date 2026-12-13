(() => {
  const COLUMN_IDS = ['todo', 'inprogress', 'done'];
  const COLUMN_NAMES = {
    todo: 'A Fazer',
    inprogress: 'Em Andamento',
    done: 'Pronto'
  };
  const STORAGE_KEY = 'boardData';
  const today = getLocalDateString(new Date());
  const boardElement = document.getElementById('board');
  const taskTemplate = document.getElementById('task-template');
  const form = document.getElementById('task-form');
  const titleInput = document.getElementById('task-title');
  const dateInput = document.getElementById('task-date');
  const priorityInput = document.getElementById('task-priority');
  const titleError = document.getElementById('title-error');
  const themeToggle = document.getElementById('theme-toggle');
  const notification = document.getElementById('notification');
  const notificationMessage = document.getElementById('notification-message');
  const undoButton = document.getElementById('undo-delete');
  const progressTrack = document.getElementById('progress-track');
  const progressFill = document.getElementById('progress-fill');
  const progressLabel = document.getElementById('progress-label');
  const progressPercent = document.getElementById('progress-percent');

  let loadIssueScheduled = false;
  let board = loadBoard();
  let deletedTask = null;
  let notificationTimer = 0;

  function getLocalDateString(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  function normalizeDate(date) {
    if (typeof date !== 'string' || date === 'Sem data' || !date) return '';
    return /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : '';
  }

  function normalizeTask(task, column) {
    if (!task || typeof task !== 'object' || typeof task.title !== 'string') return null;
    return {
      id: typeof task.id === 'string' || typeof task.id === 'number'
        ? String(task.id)
        : `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      title: task.title,
      date: normalizeDate(task.date),
      priority: task.priority === 'urgente' ? 'urgente' : 'normal',
      column
    };
  }

  function loadBoard() {
    const emptyBoard = { todo: [], inprogress: [], done: [] };
    let invalidEntries = 0;
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) return emptyBoard;
      const parsed = JSON.parse(saved);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        throw new TypeError('Os dados salvos não têm o formato de um quadro.');
      }
      COLUMN_IDS.forEach((column) => {
        const tasks = parsed[column];
        if (tasks === undefined) return;
        if (!Array.isArray(tasks)) {
          invalidEntries += 1;
          return;
        }
        const validTasks = tasks
          .map((task) => normalizeTask(task, column))
          .filter(Boolean);
        invalidEntries += tasks.length - validTasks.length;
        emptyBoard[column] = validTasks;
      });
      if (invalidEntries) {
        reportLoadIssue(
          'Alguns dados salvos estavam inválidos e foram ignorados.',
          new TypeError(`${invalidEntries} registro(s) inválido(s).`)
        );
      }
    } catch (error) {
      reportLoadIssue('Não foi possível carregar as tarefas salvas.', error);
    }
    return emptyBoard;
  }

  function reportLoadIssue(message, error) {
    console.error(message, error);
    if (loadIssueScheduled) return;
    loadIssueScheduled = true;
    window.addEventListener('DOMContentLoaded', () => showNotification(message), { once: true });
  }

  function saveBoard() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(board));
      return true;
    } catch (error) {
      console.error('Não foi possível salvar as tarefas.', error);
      showNotification('Não foi possível salvar as tarefas neste navegador.');
      return false;
    }
  }

  function findTask(taskId) {
    for (const column of COLUMN_IDS) {
      const index = board[column].findIndex((task) => task.id === taskId);
      if (index !== -1) return { task: board[column][index], column, index };
    }
    return null;
  }

  function compareDates(first, second) {
    if (!first.date && !second.date) return 0;
    if (!first.date) return 1;
    if (!second.date) return -1;
    return first.date.localeCompare(second.date);
  }

  function sortTasks(column) {
    board[column].sort((first, second) => {
      if (column !== 'done' && first.priority !== second.priority) {
        return first.priority === 'urgente' ? -1 : 1;
      }
      return compareDates(first, second);
    });
  }

  function formatDate(date) {
    const [year, month, day] = date.split('-');
    const shortDate = `${day}/${month}`;
    return year === String(new Date().getFullYear()) ? shortDate : `${shortDate}/${year}`;
  }

  function setDeadlineBadge(badge, task) {
    if (!task.date) {
      badge.textContent = 'Sem prazo';
      badge.className = 'task-badge task-deadline deadline-none';
    } else if (task.date < today && task.column !== 'done') {
      badge.textContent = `⚠️ Atrasada · ${formatDate(task.date)}`;
      badge.className = 'task-badge task-deadline deadline-overdue';
    } else if (task.date === today) {
      badge.textContent = '⏰ Hoje';
      badge.className = 'task-badge task-deadline deadline-today';
    } else {
      badge.textContent = `📅 ${formatDate(task.date)}`;
      badge.className = 'task-badge task-deadline deadline-default';
    }
  }

  function createTaskElement(task) {
    const fragment = taskTemplate.content.cloneNode(true);
    const card = fragment.querySelector('.task-card');
    const title = fragment.querySelector('.task-title');
    const priority = fragment.querySelector('.task-priority');
    const deadline = fragment.querySelector('.task-deadline');
    const previousButton = fragment.querySelector('.move-previous');
    const nextButton = fragment.querySelector('.move-next');
    const columnIndex = COLUMN_IDS.indexOf(task.column);

    card.dataset.taskId = task.id;
    card.dataset.column = task.column;
    card.classList.add(`priority-${task.priority}`);
    title.textContent = task.title;
    priority.textContent = task.priority === 'urgente' ? 'Urgente' : 'Normal';
    priority.className = `task-badge task-priority priority-${task.priority}`;
    setDeadlineBadge(deadline, task);
    previousButton.hidden = columnIndex === 0;
    nextButton.hidden = columnIndex === COLUMN_IDS.length - 1;
    previousButton.setAttribute('aria-label', `Mover "${task.title}" para ${COLUMN_NAMES[COLUMN_IDS[columnIndex - 1]] || 'a coluna anterior'}`);
    nextButton.setAttribute('aria-label', `Mover "${task.title}" para ${COLUMN_NAMES[COLUMN_IDS[columnIndex + 1]] || 'a próxima coluna'}`);

    return fragment;
  }

  function updateProgress() {
    const total = COLUMN_IDS.reduce((sum, column) => sum + board[column].length, 0);
    const completed = board.done.length;
    const percent = total ? Math.round((completed / total) * 100) : 0;
    const text = `${completed} de ${total} concluídas`;
    progressLabel.textContent = text;
    progressPercent.textContent = `${percent}%`;
    progressTrack.setAttribute('aria-valuemax', String(Math.max(total, 1)));
    progressTrack.setAttribute('aria-valuenow', String(completed));
    progressTrack.setAttribute('aria-valuetext', text);
    progressFill.style.width = `${percent}%`;
  }

  function renderBoard() {
    COLUMN_IDS.forEach((column) => {
      sortTasks(column);
      const columnElement = document.getElementById(column);
      const list = columnElement.querySelector('[data-task-list]');
      const count = board[column].length;
      columnElement.classList.toggle('has-tasks', count > 0);
      columnElement.querySelector('.column-count').textContent = String(count);
      columnElement.querySelector('.column-count').setAttribute(
        'aria-label',
        `${count} ${count === 1 ? 'tarefa' : 'tarefas'}`
      );
      list.replaceChildren(...board[column].map(createTaskElement));
    });
    updateProgress();
  }

  function clearTitleError() {
    titleError.hidden = true;
    titleInput.removeAttribute('aria-invalid');
    titleInput.classList.remove('has-error');
  }

  function showTitleError() {
    titleError.hidden = false;
    titleInput.setAttribute('aria-invalid', 'true');
    titleInput.classList.add('has-error');
    titleInput.focus();
  }

  function addTask(event) {
    event.preventDefault();
    const title = titleInput.value.trim();
    if (!title) {
      showTitleError();
      return;
    }
    clearTitleError();
    board.todo.push({
      id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      title,
      date: normalizeDate(dateInput.value),
      priority: priorityInput.value === 'urgente' ? 'urgente' : 'normal',
      column: 'todo'
    });
    saveBoard();
    renderBoard();
    form.reset();
    titleInput.focus();
  }

  function moveTask(taskId, direction) {
    const found = findTask(taskId);
    if (!found) return;
    const destinationIndex = COLUMN_IDS.indexOf(found.column) + direction;
    if (destinationIndex < 0 || destinationIndex >= COLUMN_IDS.length) return;
    board[found.column].splice(found.index, 1);
    const destination = COLUMN_IDS[destinationIndex];
    found.task.column = destination;
    board[destination].push(found.task);
    saveBoard();
    renderBoard();
  }

  function showNotification(message, undoAvailable) {
    window.clearTimeout(notificationTimer);
    notificationMessage.textContent = message;
    undoButton.hidden = !undoAvailable;
    notification.hidden = false;
    notificationTimer = window.setTimeout(() => {
      notification.hidden = true;
      deletedTask = null;
    }, 6000);
  }

  function deleteTask(taskId) {
    const found = findTask(taskId);
    if (!found) return;
    deletedTask = { ...found, task: { ...found.task } };
    board[found.column].splice(found.index, 1);
    saveBoard();
    renderBoard();
    showNotification(`Tarefa "${found.task.title}" excluída.`, true);
  }

  function undoDelete() {
    if (!deletedTask) return;
    const { task, column, index } = deletedTask;
    board[column].splice(Math.min(index, board[column].length), 0, task);
    deletedTask = null;
    window.clearTimeout(notificationTimer);
    notification.hidden = true;
    saveBoard();
    renderBoard();
  }

  function changeTheme() {
    const currentTheme = document.documentElement.dataset.tema;
    const nextTheme = currentTheme === 'escuro' ? 'claro' : 'escuro';
    document.documentElement.dataset.tema = nextTheme;
    updateThemeButton(nextTheme);
    try {
      localStorage.setItem('tema', nextTheme);
    } catch (error) {
      console.error('Não foi possível salvar a preferência de tema.', error);
      showNotification('Não foi possível salvar a preferência de tema.');
    }
  }

  function updateThemeButton(theme) {
    const darkMode = theme === 'escuro';
    const label = darkMode ? 'Ativar modo claro' : 'Ativar modo escuro';
    themeToggle.textContent = darkMode ? '☀️' : '🌙';
    themeToggle.title = label;
    themeToggle.setAttribute('aria-label', label);
  }

  form.addEventListener('submit', addTask);
  titleInput.addEventListener('input', () => {
    if (titleInput.value.trim()) clearTitleError();
  });
  themeToggle.addEventListener('click', changeTheme);
  undoButton.addEventListener('click', undoDelete);

  boardElement.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-action]');
    if (!button || !boardElement.contains(button)) return;
    const card = button.closest('.task-card');
    if (!card) return;
    if (button.dataset.action === 'delete') {
      deleteTask(card.dataset.taskId);
    } else if (button.dataset.action === 'move') {
      moveTask(card.dataset.taskId, Number(button.dataset.direction));
    }
  });

  boardElement.addEventListener('dragstart', (event) => {
    const card = event.target.closest('.task-card');
    if (!card || !event.dataTransfer) return;
    event.dataTransfer.setData('text/plain', card.dataset.taskId);
    event.dataTransfer.effectAllowed = 'move';
    card.classList.add('is-dragging');
  });

  boardElement.addEventListener('dragend', (event) => {
    const card = event.target.closest('.task-card');
    if (card) card.classList.remove('is-dragging');
    boardElement.querySelectorAll('.is-drop-target').forEach((column) => {
      column.classList.remove('is-drop-target');
    });
  });

  boardElement.addEventListener('dragover', (event) => {
    const column = event.target.closest('.column');
    if (!column || !boardElement.contains(column)) return;
    event.preventDefault();
    boardElement.querySelectorAll('.is-drop-target').forEach((target) => {
      if (target !== column) target.classList.remove('is-drop-target');
    });
    column.classList.add('is-drop-target');
  });

  boardElement.addEventListener('dragleave', (event) => {
    const column = event.target.closest('.column');
    if (column && !column.contains(event.relatedTarget)) column.classList.remove('is-drop-target');
  });

  boardElement.addEventListener('drop', (event) => {
    const column = event.target.closest('.column');
    if (!column || !boardElement.contains(column)) return;
    event.preventDefault();
    column.classList.remove('is-drop-target');
    const taskId = event.dataTransfer && event.dataTransfer.getData('text/plain');
    const found = taskId && findTask(taskId);
    if (!found || found.column === column.dataset.column) return;
    board[found.column].splice(found.index, 1);
    found.task.column = column.dataset.column;
    board[column.dataset.column].push(found.task);
    saveBoard();
    renderBoard();
  });

  updateThemeButton(document.documentElement.dataset.tema);
  renderBoard();
})();
