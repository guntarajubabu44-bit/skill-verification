import React, { useState } from 'react';
import { CheckSquare, Square, Plus, Calendar, Clock, CheckCircle2 } from 'lucide-react';
import Card from '../common/Card.jsx';
import Button from '../common/Button.jsx';
import Badge from '../common/Badge.jsx';
import { MOCK_TASKS, navigatorApi } from '../../api/navigatorApi.js';
import { useToast } from '../common/Toast.jsx';

export const FollowUpTasksCard = ({ patientId = 'pat-001' }) => {
  const { addToast } = useToast();

  const [tasks, setTasks] = useState(MOCK_TASKS);
  const [newTitle, setNewTitle] = useState('');
  const [newDueDate, setNewDueDate] = useState(
    new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  );
  const [isAdding, setIsAdding] = useState(false);

  const handleToggleTask = async (taskId, currentStatus) => {
    const nextStatus = currentStatus === 'completed' ? 'pending' : 'completed';
    try {
      await navigatorApi.updateFollowUpTask(taskId, { status: nextStatus });
      setTasks((prev) =>
        prev.map((t) => (t._id === taskId ? { ...t, status: nextStatus } : t))
      );
      addToast(
        nextStatus === 'completed' ? 'Follow-up task marked completed.' : 'Task restored to pending.',
        'success'
      );
    } catch (err) {
      addToast('Failed to update task status.', 'error');
    }
  };

  const handleCreateTask = async (e) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    try {
      const created = await navigatorApi.createFollowUpTask({
        patientId,
        title: newTitle.trim(),
        dueDate: newDueDate,
        priority: 'routine',
      });

      setTasks((prev) => [...prev, created]);
      setNewTitle('');
      setIsAdding(false);
      addToast('Follow-up task created.', 'success');
    } catch (err) {
      addToast('Failed to create task.', 'error');
    }
  };

  return (
    <Card className="p-5 space-y-4 bg-white border-slate-200" data-testid="follow-up-tasks-card">
      <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
        <div className="flex items-center gap-2">
          <CheckSquare className="w-5 h-5 text-teal-600" />
          <h3 className="text-sm font-bold text-slate-800">
            Care Coordination & Follow-up Tasks
          </h3>
        </div>
        <button
          onClick={() => setIsAdding(!isAdding)}
          className="text-xs font-bold text-teal-700 hover:text-teal-900 flex items-center gap-1 min-h-[36px]"
          data-testid="toggle-add-task-btn"
        >
          <Plus className="w-4 h-4" />
          <span>{isAdding ? 'Cancel' : 'Add Task'}</span>
        </button>
      </div>

      {isAdding && (
        <form onSubmit={handleCreateTask} className="p-3 bg-slate-50 rounded-xl space-y-2 text-xs border border-slate-200">
          <input
            type="text"
            data-testid="new-task-title-input"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="e.g. Call patient son before 9 AM on Monday..."
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-800 focus:ring-2 focus:ring-teal-500"
          />
          <div className="flex items-center justify-between gap-2">
            <input
              type="date"
              value={newDueDate}
              onChange={(e) => setNewDueDate(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
            />
            <Button size="sm" variant="primary" type="submit" className="min-h-[36px]" data-testid="save-new-task-btn">
              Save Task
            </Button>
          </div>
        </form>
      )}

      <div className="space-y-2" data-testid="tasks-list">
        {tasks.map((task) => {
          const isDone = task.status === 'completed';
          return (
            <div
              key={task._id}
              onClick={() => handleToggleTask(task._id, task.status)}
              data-testid={`task-item-${task._id}`}
              className={`p-3 rounded-xl border cursor-pointer flex items-center justify-between transition-all ${
                isDone
                  ? 'bg-slate-50/70 border-slate-200 text-slate-400 line-through'
                  : 'bg-white border-slate-200 hover:border-teal-300 shadow-2xs text-slate-800'
              }`}
            >
              <div className="flex items-center gap-2.5">
                {isDone ? (
                  <CheckCircle2 className="w-4 h-4 text-teal-600 flex-shrink-0" />
                ) : (
                  <Square className="w-4 h-4 text-slate-400 flex-shrink-0" />
                )}
                <span className="text-xs font-medium">{task.title}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-slate-400 font-mono">
                  Due: {new Date(task.dueDate).toLocaleDateString()}
                </span>
                <Badge variant={isDone ? 'neutral' : task.priority === 'urgent' ? 'danger' : 'primary'} size="sm">
                  {task.status.toUpperCase()}
                </Badge>
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
};

export default FollowUpTasksCard;
