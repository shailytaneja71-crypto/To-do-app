function TodoItem({ todo, deleteTodo, toggleTodo }) {
  return (
    <div className="todo">
      <span
        className={todo.completed? "done" : ""}
        onClick={() => toggleTodo(todo.id)}
      >
        {todo.text}
      </span>
      <button
        className="delete"
        onClick={() => deleteTodo(todo.id)}
      >
        ✕
      </button>
    </div>
  );
}

export default TodoItem;