import TodoItem from "./TodoItem"
import { useState, useEffect } from "react"

const API_URL = 'http://localhost:5000/api';

export default function App() {

  const [tareas, setTareas] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(true);

  // Cargar tareas al montarse
  useEffect(() => {
    cargarTareas();
  }, []);

  const cargarTareas = async () => {
    try {
      const response = await fetch(`${API_URL}/tareas`);
      if (!response.ok) throw new Error('Error cargando tareas');
      const data = await response.json();
      setTareas(data);
    } catch (err) {
      console.error('Error:', err);
      setTareas([]);
    } finally {
      setLoading(false);
    }
  };

  const agregarTarea = async () => {
    if (!input.trim()) return;

    try {
      const response = await fetch(`${API_URL}/tareas`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tarea: input.trim() })
      });
      
      if (!response.ok) throw new Error('Error agregando tarea');
      setInput("");
      cargarTareas();
    } catch (err) {
      console.error('Error:', err);
    }
  };

  const toggleCompleted = async (id, currentCompleted) => {
    try {
      const response = await fetch(`${API_URL}/tareas/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ completed: !currentCompleted })
      });
      
      if (!response.ok) throw new Error('Error actualizando tarea');
      cargarTareas();
    } catch (err) {
      console.error('Error:', err);
    }
  };

  const eliminarTarea = async (id) => {
    try {
      const response = await fetch(`${API_URL}/tareas/${id}`, {
        method: 'DELETE'
      });
      
      if (!response.ok) throw new Error('Error eliminando tarea');
      cargarTareas();
    } catch (err) {
      console.error('Error:', err);
    }
  }

  return (
    <div className="max-w-md mx-auto mt-10 p-2  rounded shadow">
      <h1 className="text-3xl font-bold mb-5 text-center">TODO LIST APP</h1>
      
      {loading ? (
        <p className="text-center text-gray-400">Cargando tareas...</p>
      ) : (
        <>
          <div className="flex gap-3 mb-5">
            <input 
              className="flex-1 p-2 border rounded" 
              type="text" 
              value={input} 
              onChange={(e) => setInput(e.target.value)} 
              onKeyPress={(e) => e.key === 'Enter' && agregarTarea()}
              placeholder="Añadir Tarea" 
            />
            <button 
              className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600" 
              onClick={agregarTarea}
            >
              Añadir
            </button>
          </div>

          <div className="space-y-2">
            {tareas.length === 0 ? (
              <p className="text-center text-gray-400">No hay tareas</p>
            ) : (
              tareas.map((tarea) => (
                <TodoItem 
                  key={tarea.id_tarea} 
                  tarea={tarea} 
                  toggleCompleted={() => toggleCompleted(tarea.id_tarea, tarea.completed)} 
                  eliminarTarea={() => eliminarTarea(tarea.id_tarea)} 
                />
              ))
            )}
          </div>
        </>
      )}
    </div>
  )
}