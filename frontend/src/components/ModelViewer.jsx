import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader';
import { Upload, Loader2, AlertCircle, Clock, RotateCcw } from 'lucide-react';

function Model({ geometry }) {
    const meshRef = useRef();

    const processedGeometry = useMemo(() => {
        if (!geometry) return null;

        const geo = geometry.clone();
        geo.computeBoundingBox();
        geo.computeVertexNormals();

        // Center horizontally (X, Z), place bottom on grid (Y=0)
        const center = new THREE.Vector3();
        geo.boundingBox.getCenter(center);
        const minY = geo.boundingBox.min.y;
        geo.translate(-center.x, -minY, -center.z);

        // Scale to fit in a 2-unit box
        geo.computeBoundingBox();
        const size = new THREE.Vector3();
        geo.boundingBox.getSize(size);
        const maxDim = Math.max(size.x, size.y, size.z);
        if (maxDim > 0) {
            const s = 2 / maxDim;
            geo.scale(s, s, s);
        }

        return geo;
    }, [geometry]);

    if (!processedGeometry) return null;

    return (
        <mesh ref={meshRef} geometry={processedGeometry} castShadow receiveShadow>
            <meshPhongMaterial
                color="#6b9bd2"
                specular="#ffffff"
                shininess={80}
                side={THREE.DoubleSide}
            />
        </mesh>
    );
}

const DEFAULT_CAMERA_POSITION = [3, 2.5, 3];
const DEFAULT_CAMERA_TARGET = [0, 0, 0];

function CameraController({ resetTrigger }) {
    const { camera } = useThree();
    const controlsRef = useRef();

    useEffect(() => {
        if (resetTrigger > 0 && controlsRef.current) {
            camera.position.set(...DEFAULT_CAMERA_POSITION);
            controlsRef.current.target.set(...DEFAULT_CAMERA_TARGET);
            controlsRef.current.update();
        }
    }, [resetTrigger, camera]);

    return (
        <OrbitControls
            ref={controlsRef}
            enablePan={true}
            enableZoom={true}
            enableRotate={true}
            minDistance={1}
            maxDistance={20}
        />
    );
}

function Scene({ geometry, resetTrigger }) {
    return (
        <>
            <ambientLight intensity={0.6} />
            <directionalLight position={[5, 5, 5]} intensity={0.8} castShadow />
            <directionalLight position={[-5, -3, -5]} intensity={0.3} />
            <pointLight position={[0, 10, 0]} intensity={0.4} />

            <Model geometry={geometry} />

            <gridHelper args={[10, 10, '#555555', '#333333']} rotation={[0, 0, 0]} />

            <CameraController resetTrigger={resetTrigger} />
        </>
    );
}

export default function ModelViewer({ projectId, modelFilename, modelStatus }) {
    const [geometry, setGeometry] = useState(null);
    const [loadError, setLoadError] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [resetTrigger, setResetTrigger] = useState(0);

    const handleResetView = useCallback(() => {
        setResetTrigger(prev => prev + 1);
    }, []);

    useEffect(() => {
        if (!modelFilename || modelStatus !== 'completed' || !projectId) {
            setGeometry(null);
            return;
        }

        const token = localStorage.getItem('token');
        const url = `/api/projects/${projectId}/model-file?token=${token}`;
        const ext = modelFilename.split('.').pop().toLowerCase();

        setIsLoading(true);
        setLoadError(null);
        setGeometry(null);

        // Use fetch to get the file as ArrayBuffer, then parse with the appropriate loader
        fetch(url)
            .then(response => {
                if (!response.ok) throw new Error(`HTTP ${response.status}`);
                return response.arrayBuffer();
            })
            .then(buffer => {
                let geo;
                if (ext === 'stl') {
                    const loader = new STLLoader();
                    geo = loader.parse(buffer);
                } else if (ext === 'obj') {
                    const text = new TextDecoder().decode(buffer);
                    const loader = new OBJLoader();
                    const obj = loader.parse(text);
                    obj.traverse((child) => {
                        if (child.isMesh && !geo) {
                            geo = child.geometry;
                        }
                    });
                } else if (ext === '3mf') {
                    // 3MF is processed on backend by trimesh.
                    // For the 3D viewer, 3MF is a ZIP-based format.
                    // We attempt to load it; if not supported, show a message.
                    setLoadError('3MF-файл обработан на сервере. 3D-просмотр доступен для STL и OBJ файлов. Результаты анализа модели показаны ниже.');
                    return;
                }

                if (geo) {
                    setGeometry(geo);
                } else {
                    setLoadError('Не удалось распознать геометрию');
                }
            })
            .catch(err => {
                console.error('Model fetch error:', err);
                setLoadError(`Ошибка загрузки: ${err.message}`);
            })
            .finally(() => {
                setIsLoading(false);
            });
    }, [projectId, modelFilename, modelStatus]);

    // Placeholder: no model uploaded
    if (!modelFilename) {
        return (
            <div className="w-full h-full flex items-center justify-center bg-gray-900">
                <div className="text-center">
                    <Upload className="w-16 h-16 text-gray-600 mx-auto mb-4" />
                    <p className="text-gray-400 text-lg font-medium">Загрузите 3D-модель</p>
                    <p className="text-gray-500 text-sm mt-1">Поддерживаемые форматы: STL, OBJ, 3MF</p>
                </div>
            </div>
        );
    }

    // Processing states
    if (modelStatus === 'pending' || modelStatus === 'processing') {
        return (
            <div className="w-full h-full flex items-center justify-center bg-gray-900">
                <div className="text-center">
                    {modelStatus === 'pending' ? (
                        <Clock className="w-16 h-16 text-yellow-500 mx-auto mb-4" />
                    ) : (
                        <Loader2 className="w-16 h-16 text-blue-500 mx-auto mb-4 animate-spin" />
                    )}
                    <p className="text-gray-300 text-lg font-medium">
                        {modelStatus === 'pending' ? 'В очереди на обработку...' : 'Обработка модели...'}
                    </p>
                    <p className="text-gray-500 text-sm mt-1">{modelFilename}</p>
                </div>
            </div>
        );
    }

    // Error/info state for 3MF or other errors
    if (loadError) {
        const is3mfInfo = modelFilename?.endsWith('.3mf') && modelStatus === 'completed';
        return (
            <div className="w-full h-full flex items-center justify-center bg-gray-900">
                <div className="text-center max-w-sm">
                    {is3mfInfo ? (
                        <Upload className="w-16 h-16 text-blue-400 mx-auto mb-4" />
                    ) : (
                        <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
                    )}
                    <p className={`text-lg font-medium ${is3mfInfo ? 'text-gray-300' : 'text-gray-300'}`}>
                        {is3mfInfo ? 'Модель 3MF обработана' : 'Ошибка'}
                    </p>
                    <p className="text-gray-500 text-sm mt-1">{loadError}</p>
                </div>
            </div>
        );
    }

    // General error state (e.g. model_status === 'error')
    if (modelStatus === 'error') {
        return (
            <div className="w-full h-full flex items-center justify-center bg-gray-900">
                <div className="text-center">
                    <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
                    <p className="text-gray-300 text-lg font-medium">Ошибка обработки модели</p>
                    <p className="text-gray-500 text-sm mt-1">Попробуйте загрузить файл повторно</p>
                </div>
            </div>
        );
    }

    // Loading model file
    if (isLoading) {
        return (
            <div className="w-full h-full flex items-center justify-center bg-gray-900">
                <div className="text-center">
                    <Loader2 className="w-16 h-16 text-blue-500 mx-auto mb-4 animate-spin" />
                    <p className="text-gray-300 text-lg font-medium">Загрузка модели...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="w-full h-full relative" style={{ minHeight: '300px' }}>
            <Canvas
                camera={{ position: DEFAULT_CAMERA_POSITION, fov: 50, near: 0.01, far: 100 }}
                shadows
                style={{ background: '#1a1a2e' }}
            >
                <Scene geometry={geometry} resetTrigger={resetTrigger} />
            </Canvas>

            {/* Filename badge */}
            <div className="absolute top-3 left-3 bg-black/50 text-white text-xs px-2 py-1 rounded">
                {modelFilename}
            </div>

            {/* Reset view button */}
            <button
                onClick={handleResetView}
                className="absolute top-3 right-3 bg-black/50 hover:bg-black/70 text-white p-2 rounded-lg transition"
                title="Сбросить вид"
            >
                <RotateCcw className="w-4 h-4" />
            </button>

            {/* Controls hint */}
            <div className="absolute bottom-3 right-3 bg-black/50 text-gray-300 text-xs px-2 py-1 rounded">
                ЛКМ — вращение • Колёсико — масштаб • ПКМ — перемещение
            </div>
        </div>
    );
}
