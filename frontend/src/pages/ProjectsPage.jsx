import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { projectsAPI } from '../api';
import toast from 'react-hot-toast';
import { Plus, FolderOpen, Trash2, LogOut, Box, Calendar, User } from 'lucide-react';

export default function ProjectsPage({ user, onLogout }) {
    const [projects, setProjects] = useState([]);
    const [loading, setLoading] = useState(true);
    const [creating, setCreating] = useState(false);
    const navigate = useNavigate();

    useEffect(() => {
        loadProjects();
    }, []);

    const loadProjects = async () => {
        try {
            const res = await projectsAPI.list();
            setProjects(res.data);
        } catch (err) {
            toast.error('Ошибка загрузки проектов');
        } finally {
            setLoading(false);
        }
    };

    const createProject = async () => {
        setCreating(true);
        try {
            const res = await projectsAPI.create({ title: 'Новый проект' });
            navigate(`/project/${res.data.id}`);
        } catch (err) {
            toast.error('Ошибка создания проекта');
        } finally {
            setCreating(false);
        }
    };

    const deleteProject = async (e, id) => {
        e.stopPropagation();
        if (!confirm('Удалить проект?')) return;
        try {
            await projectsAPI.delete(id);
            setProjects(projects.filter((p) => p.id !== id));
            toast.success('Проект удалён');
        } catch (err) {
            toast.error('Ошибка удаления');
        }
    };

    const formatDate = (dateStr) => {
        if (!dateStr) return '';
        const d = new Date(dateStr);
        return d.toLocaleDateString('ru-RU', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        });
    };

    const getStatusBadge = (status) => {
        const map = {
            pending: { text: 'Ожидание', color: 'bg-yellow-100 text-yellow-800' },
            processing: { text: 'Обработка', color: 'bg-blue-100 text-blue-800' },
            completed: { text: 'Готово', color: 'bg-green-100 text-green-800' },
            error: { text: 'Ошибка', color: 'bg-red-100 text-red-800' },
        };
        const info = map[status] || { text: 'Нет модели', color: 'bg-gray-100 text-gray-600' };
        return (
            <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${info.color}`}>
                {info.text}
            </span>
        );
    };

    return (
        <div className="min-h-screen bg-slate-50">
            {/* Header */}
            <header className="bg-white border-b border-gray-200 shadow-sm">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <Box className="w-8 h-8 text-blue-600" />
                        <div>
                            <h1 className="text-xl font-bold text-gray-900">3D Калькулятор стоимости</h1>
                            <p className="text-sm text-gray-500">Расчёт стоимости изготовления деталей</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-4">
                        <div className="flex items-center gap-2 text-sm text-gray-600">
                            <User className="w-4 h-4" />
                            {user.username}
                        </div>
                        <button
                            onClick={onLogout}
                            className="flex items-center gap-1 text-sm text-gray-500 hover:text-red-600 transition"
                        >
                            <LogOut className="w-4 h-4" />
                            Выйти
                        </button>
                    </div>
                </div>
            </header>

            {/* Content */}
            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <div className="flex items-center justify-between mb-6">
                    <h2 className="text-lg font-semibold text-gray-900">Мои проекты</h2>
                    <button
                        onClick={createProject}
                        disabled={creating}
                        className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-blue-700 transition disabled:opacity-50"
                    >
                        <Plus className="w-4 h-4" />
                        Новый проект
                    </button>
                </div>

                {loading ? (
                    <div className="flex justify-center py-20">
                        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600"></div>
                    </div>
                ) : projects.length === 0 ? (
                    <div className="text-center py-20 bg-white rounded-xl border border-gray-200">
                        <FolderOpen className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                        <h3 className="text-lg font-medium text-gray-900 mb-1">Нет проектов</h3>
                        <p className="text-gray-500 mb-4">Создайте первый проект для расчёта стоимости</p>
                        <button
                            onClick={createProject}
                            className="inline-flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-blue-700 transition"
                        >
                            <Plus className="w-4 h-4" />
                            Создать проект
                        </button>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {projects.map((project) => (
                            <div
                                key={project.id}
                                onClick={() => navigate(`/project/${project.id}`)}
                                className="bg-white rounded-xl border border-gray-200 p-5 cursor-pointer hover:shadow-md hover:border-blue-300 transition group"
                            >
                                <div className="flex items-start justify-between mb-3">
                                    <h3 className="text-base font-semibold text-gray-900 group-hover:text-blue-600 transition truncate">
                                        {project.title}
                                    </h3>
                                    <button
                                        onClick={(e) => deleteProject(e, project.id)}
                                        className="text-gray-400 hover:text-red-500 transition p-1 -mr-1 -mt-1"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>

                                {project.client_name && (
                                    <p className="text-sm text-gray-600 mb-1">
                                        <span className="text-gray-400">Клиент:</span> {project.client_name}
                                    </p>
                                )}

                                <div className="flex items-center gap-2 mb-3">
                                    {project.model_filename ? (
                                        <>
                                            <span className="text-xs text-gray-500 truncate">{project.model_filename}</span>
                                            {getStatusBadge(project.model_status)}
                                        </>
                                    ) : (
                                        <span className="text-xs text-gray-400">Модель не загружена</span>
                                    )}
                                </div>

                                {project.calc_price_per_unit && (
                                    <div className="bg-blue-50 rounded-lg px-3 py-2 mb-3">
                                        <div className="text-sm text-blue-600 font-medium">
                                            {project.calc_price_per_unit.toFixed(2)} {project.currency}/шт
                                        </div>
                                        {project.quantity > 1 && (
                                            <div className="text-xs text-blue-500">
                                                Партия {project.quantity} шт: {project.calc_price_total?.toFixed(2)} {project.currency}
                                            </div>
                                        )}
                                    </div>
                                )}

                                <div className="flex items-center gap-1 text-xs text-gray-400">
                                    <Calendar className="w-3 h-3" />
                                    {formatDate(project.updated_at)}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </main>
        </div>
    );
}
