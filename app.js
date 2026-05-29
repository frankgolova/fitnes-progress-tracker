let state = {
    exercises: [
        { id: 1, name: 'Отжимания', goal: 50 },
        { id: 2, name: 'Подтягивания', goal: 50 },
        { id: 3, name: 'Приседания', goal: 70 }
    ],
    logs: [], // Пока оставим пустым
    editingExerciseId: null
};

const saved = localStorage.getItem('fitnessData')
if(saved) {
    state = JSON.parse(saved)

}

function getDaysDifference(oldDateStr, newDateStr) {
    const oldDate = new Date(oldDateStr);
    const newDate = new Date(newDateStr);
    const diffInMs = newDate - oldDate;
    return Math.floor(diffInMs / (1000 * 60 * 60 * 24));
}

// отображаем сегодняшнюю дату 
function updateDateDisplay(){
    const dataElement = document.getElementById('date')
    if(dataElement){
        const option = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }
        const formattedDate = new Date().toLocaleDateString('ru-Ru', option)
        dataElement.textContent = `${formattedDate}`
    }
}
// рендер данных из state
function render(data) {
    const exerciseList = document.getElementById('exercise-list'); //
    
    // 1. Сначала очищаем старое
    exerciseList.innerHTML = '';

    if (data.length === 0) {
        exerciseList.innerHTML = `<p class="full-width">Список пуст. Добавьте упражнение!</p>`;
        return;
    }
    
    // 2. Создаем HTML для всех карточек
    const htmlString = data.map(exercise => {
        const today = getTodayDate(); // Получаем сегодняшнюю дату в формате YYYY-MM-DD
        const todayLogs = state.logs.filter(log => log.exerciseId === exercise.id && log.date === today);

        // формируем список подходов (HTML строку) для каждого упражнения
        const setsHtml = todayLogs.map((log, index) =>
            `<li>Сет ${index + 1}: <b>${log.reps} повторений</b></li>`).join('');

        const isEditing = exercise.id === state.editingExerciseId
        let goalHtml

        const isReached = exercise.doneToday >= exercise.goal;

        const achievementHtml = isReached ? `<p class="success-msg">Цель дня достигнута</p>` : '';
        

        if(isEditing) {
            goalHtml = `
            <input id="goal-input-${exercise.id}" value="${exercise.goal}">
            <button class="save-goal" data-id=${exercise.id}>Сохранить</button>`
        }
        else {
            goalHtml = `
        <p>Цель: ${exercise.goal}</p>
        <button class="change-goal" data-id=${exercise.id}>Изм.</button>
    `
        }

        // Кавычка ` должна быть на той же строке, что и return!
        return `<article class="exercise-card">
            <div class="container-flex">
            <h3>${exercise.name}</h3>
            ${achievementHtml}
            </div>
            
            <div class="container-flex">
            ${goalHtml}
            </div>
            
            <div class="set-history">
                <p>Повторений сегодня: ${exercise.doneToday || 0}</p>
                <ul>${setsHtml || 'пока нет подходов'}</ul>
            </div>

            <div class="card-controls">
                <input type="number"
                    id="input-${exercise.id}"
                    placeholder="Кол-во повторений"
                    class="reps-input"
                    min="1">
           
            <button class="add-log-btn" data-id=${exercise.id}>Добавить повторение</button>
            <button class="undo-btn" data-id=${exercise.id}>Отмена</button>
            <button class="delete-exercise-btn" data-id=${exercise.id}>Удалить упражнение</button>
            </div>
        </article>`;
    }).join('');

    // 3. Вставляем всё разом в DOM
    exerciseList.innerHTML = htmlString;
}

// Вызываем функцию, чтобы увидеть начальные данные
render(prepareDisplayData(state));
updateDateDisplay()

// функция сегодняшней даты
function getTodayDate() {
    return new Date().toISOString().split('T')[0]; // Получаем сегодняшнюю дату в формате YYYY-MM-DD
}

// функция сохранения данных в localStorage
function saveData(state) {
    localStorage.setItem('fitnessData', JSON.stringify(state))
}

// прогресс упражнения 
function getExerciseProgress(exerciseId, logs) {
    const today = getTodayDate(); // Получаем сегодняшнюю дату в формате YYYY-MM-DD
    // сумму повторений по конкретному id упражнения и сегодняшней дате
    return logs
        .filter(log => log.exerciseId === exerciseId && log.date === today)
        .reduce((total, log) => total + log.reps, 0);
}

function prepareDisplayData(state) {
    return state.exercises.map(exercise => ({
        ...exercise,
        doneToday: getExerciseProgress(exercise.id, state.logs)
    }));
}

// добавление лога
function addLog(exerciseID) {
    const input = document.getElementById(`input-${exerciseID}`);
    const reps = parseInt(input.value);

    if (!reps || reps <= 0) return; // Если введено не число или число меньше или равно 0, не добавляем лог
    const newLog = {
        id: Date.now(),
        exerciseId: Number(exerciseID),
        reps: reps, // Используем введенное значение
        date: new Date().toISOString().split('T')[0] // Текущая дата в формате YYYY-MM-DD
    }
    state.logs = [...state.logs, newLog]
    render(prepareDisplayData(state))
    saveData(state) // Сохраняем обновленные данные в localStorage после добавления лога
}

// функция сохранения измененой цели 
function saveGoal(exerciseID) {
    const input = document.getElementById(`goal-input-${exerciseID}`);
    const goal = parseInt(input.value);
    if (!goal || goal <= 0) return;
    state.exercises = state.exercises.map(exercise => {
        if (exercise.id === Number(exerciseID)) {
            return {...exercise,
                goal: goal
            }
        }
        else return exercise
        
    })
    state.editingExerciseId = null
    render(prepareDisplayData(state))
    saveData(state)
}
//отмена последнего лога
function undoLog(exerciseID) {

    const lastIndex = state.logs.findLastIndex(log => log.exerciseId === Number(exerciseID))

    if (lastIndex !== -1) {
        //Создаем новый массив без этого элемента 
        state.logs = state.logs.filter((_, index) => index !== lastIndex) // ИЛИ удаляем элемент по индексу напрямую

        saveData(state) // Сохраняем обновленные данные в localStorage после удаления лога
        render(prepareDisplayData(state)) // Рендерим упражнения с обновленными данными
    }
}
    
//удаление упражнения 
function deleteExercise(id) {
    state.exercises = state.exercises.filter(exercise => exercise.id !== id)
    state.logs = state.logs.filter(log => log.exerciseId !== id) // Удаляем все логи, связанные с этим упражнением
    render(prepareDisplayData(state))
    saveData(state) // Сохраняем обновленные данные в localStorage после удаления упражнения
}


document.getElementById('exercise-list').addEventListener('click', (event) => {
    console.log('Кликнуто:', event.target)
    if (event.target.classList.contains('add-log-btn')) {
        const exerciseId = event.target.getAttribute('data-id');
        addLog(exerciseId);
    }
    if (event.target.classList.contains('delete-exercise-btn')) {
        const exerciseId = Number(event.target.getAttribute('data-id'));
        deleteExercise(exerciseId);
    }

    if (event.target.classList.contains('undo-btn')) {
        const id = event.target.getAttribute('data-id')
        undoLog(id)
        }
    
    if (event.target.classList.contains('change-goal')) {
        state.editingExerciseId = Number(event.target.getAttribute('data-id'))
        console.log(state.editingExerciseId)
        render(prepareDisplayData(state))
    }

    if (event.target.classList.contains('save-goal')) {
        const exerciseId = Number(event.target.getAttribute('data-id'));
        saveGoal(exerciseId)
    }
})

//добавление упражнения 
function addExercise(name, goal, progression) {
    
    const newExercise = {
        id: Date.now(),
        name: name,
        goal: goal,
        progression: progression,
        lastUpdateDate: getTodayDate()
    }
    state.exercises = [...state.exercises, newExercise]
    render(prepareDisplayData(state))
    saveData(state) // Сохраняем обновленные данные в localStorage после добавления упражнения
}

//Вешает обработчик на форму submit (не забудь про event.preventDefault()), чтобы вызывать эту функцию.
document.getElementById('add-form').addEventListener('submit', (event) => {
    event.preventDefault() // Предотвращаем перезагрузку страницы при отправке формы
    const newExerciseName = document.getElementById('exercise-name').value.trim()
    const newExerciseGoal = parseInt(document.getElementById('exercise-goal').value)
    const newExerciseProgress = parseInt(document.getElementById('exercise-progression').value)
    addExercise(newExerciseName, newExerciseGoal, newExerciseProgress)
    // Очищаем поля формы после добавления упражнения
    document.getElementById('exercise-name').value = ''
    document.getElementById('exercise-goal').value = ''
    document.getElementById('exercise-progression').value = ''
})

