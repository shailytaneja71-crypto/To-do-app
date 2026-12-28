import { useEffect, useState } from "react";
import TodoForm from "./component/TodoForm";
import TodoList from "./component/TodoList";
import './App.css';

function App(){
  const[todos,setTodos] = useState([]);
  const [filter,setFilter]=useState("all")

  useEffect(()=>{
    document.title= `Todos(${todos.length})`;
  },[todos]);

  const addTodo= (text)=>{
    const newTodo={
      id:Date.now(),
      text,
      completed:false,
    };
    setTodos([newTodo,...todos]);
  }

  const deleteTodo=(id)=>{ 
    setTodos(todos.filter(todo=>todo.id!==id))
  }

  const toggleTodo=(id)=>{
    setTodos(
      todos.map(todo=>todo.id===id? {
         ...todo,completed:!todo.completed 
        }:todo
      )
    )
  }

  const filteredTodos=todos.filter(todo=>{ 
    if(filter ==="completed")
      return todo.completed;
    if (filter==="pending" ) return!todo.completed
    return true;
  })

  return(
    <div className="container">
      <div className="card">
        <h1>React Todo App</h1>
        <TodoForm addTodo={addTodo}/>
        <div className="filter">
          <button onClick={()=> setFilter("all")}>All</button>
          <button onClick={()=> setFilter("completed")}>
            Completed
          </button>
          <button onClick={()=> setFilter("pending" )}>
            Pending
          </button>
        </div>
        <TodoList
          todos={filteredTodos} 
          deleteTodo={deleteTodo}
          toggleTodo={toggleTodo}
        />
      </div>
    </div>
  )
}

export default App;