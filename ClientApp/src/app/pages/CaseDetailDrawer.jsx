import { useState, useEffect, Fragment } from 'react';
import { Transition } from '@headlessui/react';

// Status display configuration
const STATUS_CONFIG = {
    Saved: {
        color: 'bg-slate-100 text-slate-800 border-slate-300 dark:bg-slate-700 dark:text-slate-200 dark:border-slate-600',
        icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" /></svg>,
        label: 'Saved',
    },
    'Queued': {
        color: 'bg-yellow-100 text-yellow-800 border-yellow-200',
        icon: (
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
        ),
        label: 'Queued'
    },
    'Processing': {
        color: 'bg-blue-100 text-blue-800 border-blue-200',
        icon: (
            <svg className="w-4 h-4 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
        ),
        label: 'Processing'
    },
    'Completed': {
        color: 'bg-green-100 text-green-800 border-green-200',
        icon: (
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
            </svg>
        ),
        label: 'Completed'
    },
    'Failed': {
        color: 'bg-red-100 text-red-800 border-red-200',
        icon: (
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
        ),
        label: 'Failed'
    }
};

// State of the case on Radiopaedia itself, from the case listing API
const REMOTE_STATUS_LABELS = {
    draft: 'Draft',
    pending_review: 'Awaiting editorial review',
    published: 'Published',
    deleted: 'No longer on Radiopaedia'
};

// System ID to name mapping
const SYSTEM_MAP = {
    1: "Breast", 2: "Vascular", 3: "Central Nervous System", 4: "Chest",
    6: "Gastrointestinal", 7: "Head & Neck", 8: "Hepatobiliary", 9: "Musculoskeletal",
    11: "Urogenital", 12: "Paediatrics", 15: "Spine", 16: "Cardiac",
    17: "Interventional", 18: "Obstetrics", 19: "Gynaecology", 20: "Haematology",
    21: "Forensic", 22: "Oncology", 23: "Trauma", 24: "Not Applicable"
};

const DIAGNOSTIC_CERTAINTY_MAP = {
    1: "Possible", 2: "Probable", 3: "Almost Certain", 4: "Certain", 5: "Not applicable"
};

const getFileIcon = (url) => {
    if (url.endsWith('.dcm')) return '🩻';
    if (url.match(/\.(jpg|jpeg|png|gif)$/i)) return '🖼️';
    if (url.match(/\.(mp4|webm|mov)$/i)) return '🎬';
    return '📄';
};

const getFileName = (url) => url.split('/').pop();

const StudyOriginalsAccordion = ({ seriesEntries }) => {
    const [open, setOpen] = useState(false);
    const totalFiles = seriesEntries.reduce((sum, s) => sum + (s.files?.length || 0), 0);

    return (
        <div className="mt-3 border border-slate-200 dark:border-slate-600 rounded-lg overflow-hidden">
            <button
                onClick={() => setOpen(v => !v)}
                className="w-full flex items-center justify-between px-3 py-2 bg-slate-50 dark:bg-slate-900/40 hover:bg-slate-100 dark:hover:bg-slate-800/60 transition-colors text-left"
            >
                <div className="flex items-center gap-2">
                    <svg className="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                    </svg>
                    <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide">
                        Download Original Files
                    </span>
                    <span className="text-xs px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400">
                        {totalFiles} file{totalFiles !== 1 ? 's' : ''}
                    </span>
                </div>
                <svg
                    className={`w-3.5 h-3.5 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`}
                    fill="none" stroke="currentColor" viewBox="0 0 24 24"
                >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                </svg>
            </button>

            {open && (
                <div className="divide-y divide-slate-100 dark:divide-slate-700">
                    {seriesEntries.map((seriesEntry) => (
                        <div key={seriesEntry.series_id} className="px-3 py-2 bg-white dark:bg-slate-800">
                            <div className="text-xs text-slate-400 dark:text-slate-500 mb-1">
                                Series {seriesEntry.series_id}
                            </div>
                            <div className="space-y-0.5">
                                {seriesEntry.files.map((fileUrl, idx) => (
                                    <a
                                        key={idx}
                                        href={fileUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        download
                                        className="flex items-center gap-2 text-xs text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 hover:underline py-0.5"
                                    >
                                        <span>{getFileIcon(fileUrl)}</span>
                                        <span className="font-mono truncate">{getFileName(fileUrl)}</span>
                                    </a>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

const CaseDetailDrawer = ({ isOpen, onClose, caseId, adminMode = false, zIndex = 50 }) => {
    const [caseDetail, setCaseDetail] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [originals, setOriginals] = useState(null);

    // Lock body scroll when drawer is open
    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = '';
        }

        return () => {
            document.body.style.overflow = '';
        };
    }, [isOpen]);

    // Fetch case details when drawer opens
    useEffect(() => {
        if (isOpen && caseId) {
            fetchCaseDetail();
        } else {
            setCaseDetail(null);
            setOriginals(null);
            setError(null);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isOpen, caseId]);

    const fetchCaseDetail = async () => {
        setLoading(true);
        setError(null);
        try {
            const url = adminMode ? `/api/cases/${caseId}/admin` : `/api/cases/${caseId}`;
            const response = await fetch(url);
            if (!response.ok) {
                throw new Error('Failed to fetch case details');
            }
            const data = await response.json();
            setCaseDetail(data);
            if (data.radiopaediaCaseId) {
                fetchOriginals();
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const fetchOriginals = async () => {
        try {
            const response = await fetch(`/api/cases/${caseId}/originals`);
            if (response.ok) {
                const data = await response.json();
                setOriginals(data);
            }
        } catch {
            // originals are best-effort, don't surface errors
        }
    };

    const formatDate = (dateString) => {
        if (!dateString) return '';
        return new Date(dateString).toLocaleDateString('en-AU', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    const getStatusConfig = (status) => {
        return STATUS_CONFIG[status] || STATUS_CONFIG['Queued'];
    };

    const getRadiopaediaUrl = (radiopaediaCaseId) => {
        return `https://radiopaedia.org/cases/${radiopaediaCaseId}`;
    };

    return (
        <Transition show={isOpen} as={Fragment}>
            <div className="fixed inset-0 overflow-hidden" style={{ zIndex }}>
                {/* Backdrop */}
                <Transition.Child
                    as={Fragment}
                    enter="ease-out duration-300"
                    enterFrom="opacity-0"
                    enterTo="opacity-100"
                    leave="ease-in duration-200"
                    leaveFrom="opacity-100"
                    leaveTo="opacity-0"
                >
                    <div
                        className="absolute inset-0 bg-black/50 transition-opacity"
                        onClick={onClose}
                    />
                </Transition.Child>

                {/* Drawer Panel */}
                <div className="fixed inset-y-0 right-0 flex max-w-full pl-10">
                    <Transition.Child
                        as={Fragment}
                        enter="transform transition ease-in-out duration-300"
                        enterFrom="translate-x-full"
                        enterTo="translate-x-0"
                        leave="transform transition ease-in-out duration-200"
                        leaveFrom="translate-x-0"
                        leaveTo="translate-x-full"
                    >
                        <div className="w-screen max-w-xl">
                            <div className="flex h-full flex-col bg-white dark:bg-slate-800 shadow-xl">
                                {/* Header */}
                                <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between bg-slate-50 dark:bg-slate-900/50">
                                    <div>
                                        <h2 className="text-lg font-bold text-slate-900 dark:text-white">Case Details</h2>
                                        {caseDetail && (
                                            <p className="text-xs font-mono text-slate-400 dark:text-slate-500 mt-0.5">
                                                {caseDetail.id}
                                            </p>
                                        )}
                                    </div>
                                    <button
                                        onClick={onClose}
                                        className="rounded-md p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                                    >
                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                                        </svg>
                                    </button>
                                </div>

                                {/* Content */}
                                <div className="flex-1 overflow-y-auto p-6">
                                    {loading && (
                                        <div className="flex flex-col items-center justify-center h-64">
                                            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600 mb-4"></div>
                                            <p className="text-slate-500">Loading case details...</p>
                                        </div>
                                    )}

                                    {error && (
                                        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
                                            <div className="flex items-center gap-2 text-red-700 dark:text-red-400">
                                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                </svg>
                                                <span>{error}</span>
                                            </div>
                                        </div>
                                    )}

                                    {caseDetail && !loading && (
                                        <div className="space-y-6">
                                            {/* Patient Info Section */}
                                            {(caseDetail.patientName || caseDetail.patientId) && (
                                                <div className="bg-indigo-50 dark:bg-indigo-900/20 rounded-lg p-4 border border-indigo-100 dark:border-indigo-800">
                                                    <h4 className="text-sm font-bold text-indigo-700 dark:text-indigo-300 uppercase tracking-wide mb-2">
                                                        Patient Information
                                                    </h4>
                                                    <div className="text-sm">
                                                        <div className="font-medium text-slate-900 dark:text-white">
                                                            {(caseDetail.patientName || '\u2014').replace(/\^/g, ' ')}
                                                        </div>
                                                        <div className="text-slate-600 dark:text-slate-400 mt-1 flex flex-wrap gap-3">
                                                            {caseDetail.patientId && (
                                                                <span className="font-mono bg-white dark:bg-slate-800 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-600">
                                                                    ID: {caseDetail.patientId}
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            )}

                                            {/* Case Info Section */}
                                            <div className="bg-slate-50 dark:bg-slate-900/30 rounded-lg p-4">
                                                <div className="flex items-start justify-between mb-3">
                                                    <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                                                        {caseDetail.title || 'Untitled Case'}
                                                    </h3>
                                                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${getStatusConfig(caseDetail.status).color}`}>
                                                        {getStatusConfig(caseDetail.status).icon}
                                                        {getStatusConfig(caseDetail.status).label}
                                                    </span>
                                                </div>

                                                <div className="grid grid-cols-2 gap-3 text-sm">
                                                    <div>
                                                        <span className="text-slate-500 dark:text-slate-400">Age:</span>
                                                        <span className="ml-2 text-slate-900 dark:text-white">{caseDetail.age || '\u2014'}</span>
                                                    </div>
                                                    <div>
                                                        <span className="text-slate-500 dark:text-slate-400">Sex:</span>
                                                        <span className="ml-2 text-slate-900 dark:text-white capitalize">{caseDetail.sex || '\u2014'}</span>
                                                    </div>
                                                    <div>
                                                        <span className="text-slate-500 dark:text-slate-400">System:</span>
                                                        <span className="ml-2 text-slate-900 dark:text-white">{SYSTEM_MAP[caseDetail.system] || '\u2014'}</span>
                                                    </div>
                                                    <div>
                                                        <span className="text-slate-500 dark:text-slate-400">Certainty:</span>
                                                        <span className="ml-2 text-slate-900 dark:text-white">{DIAGNOSTIC_CERTAINTY_MAP[caseDetail.diagnosticCertainty] || '\u2014'}</span>
                                                    </div>
                                                    <div className="col-span-2">
                                                        <span className="text-slate-500 dark:text-slate-400">Created:</span>
                                                        <span className="ml-2 text-slate-900 dark:text-white">{formatDate(caseDetail.createdAt)}</span>
                                                    </div>
                                                    {caseDetail.remoteStatus && (
                                                        <div className="col-span-2">
                                                            <span className="text-slate-500 dark:text-slate-400">On Radiopaedia:</span>
                                                            <span className={`ml-2 font-medium ${caseDetail.remoteStatus === 'deleted' ? 'text-red-600 dark:text-red-400' : 'text-slate-900 dark:text-white'}`}>
                                                                {REMOTE_STATUS_LABELS[caseDetail.remoteStatus] || caseDetail.remoteStatus}
                                                            </span>
                                                            {caseDetail.remoteCheckedAt && (
                                                                <span className="ml-2 text-xs text-slate-400">
                                                                    (checked {formatDate(caseDetail.remoteCheckedAt)})
                                                                </span>
                                                            )}
                                                        </div>
                                                    )}
                                                    {caseDetail.radiopaediaCaseId && (
                                                        <div className="col-span-2">
                                                            <span className="text-slate-500 dark:text-slate-400">Radiopaedia Case ID:</span>
                                                            <a
                                                                href={getRadiopaediaUrl(caseDetail.radiopaediaCaseId)}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="ml-2 text-indigo-600 dark:text-indigo-400 font-mono hover:underline inline-flex items-center gap-1"
                                                            >
                                                                {caseDetail.radiopaediaCaseId}
                                                                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                                                                </svg>
                                                            </a>
                                                        </div>
                                                    )}
                                                </div>

                                                {caseDetail.errorMessage && (
                                                    <div className="mt-3 p-2 bg-red-50 dark:bg-red-900/20 rounded border border-red-200 dark:border-red-800">
                                                        <p className="text-xs text-red-600 dark:text-red-400">
                                                            <span className="font-bold">Error:</span> {caseDetail.errorMessage}
                                                        </p>
                                                    </div>
                                                )}
                                            </div>

                                            {/* Presentation Section */}
                                            {caseDetail.presentation && (
                                                <div>
                                                    <h4 className="text-sm font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wide mb-2">
                                                        Presentation
                                                    </h4>
                                                    <p className="text-sm text-slate-600 dark:text-slate-400 bg-white dark:bg-slate-900/50 rounded-lg p-3 border border-slate-200 dark:border-slate-700 whitespace-pre-wrap">
                                                        {caseDetail.presentation}
                                                    </p>
                                                </div>
                                            )}

                                            {/* Case Discussion Section */}
                                            {caseDetail.caseDiscussion && (
                                                <div>
                                                    <h4 className="text-sm font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wide mb-2">
                                                        Case Discussion
                                                    </h4>
                                                    <p className="text-sm text-slate-600 dark:text-slate-400 bg-white dark:bg-slate-900/50 rounded-lg p-3 border border-slate-200 dark:border-slate-700 whitespace-pre-wrap">
                                                        {caseDetail.caseDiscussion}
                                                    </p>
                                                </div>
                                            )}

                                            {/* Studies Section */}
                                            <div>
                                                <h4 className="text-sm font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wide mb-3">
                                                    Studies ({caseDetail.studies?.length || 0})
                                                </h4>

                                                {caseDetail.studies?.length === 0 && (
                                                    <p className="text-sm text-slate-500 italic">No studies attached</p>
                                                )}

                                                <div className="space-y-4">
                                                    {caseDetail.studies?.map((study, studyIndex) => {
                                                        const studySeriesEntries = study.radiopaediaStudyId && originals
                                                            ? (originals.original_file_urls_by_study?.[study.radiopaediaStudyId] ?? [])
                                                            : [];

                                                        return (
                                                            <div
                                                                key={study.id || studyIndex}
                                                                className="border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden"
                                                            >
                                                                {/* Study Header */}
                                                                <div className="bg-slate-100 dark:bg-slate-900/50 px-4 py-2 border-b border-slate-200 dark:border-slate-700">
                                                                    <div className="flex items-center justify-between">
                                                                        <div className="flex items-center gap-2">
                                                                            <span className="px-2 py-0.5 text-xs font-bold rounded bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-300">
                                                                                {study.modality || 'UNK'}
                                                                            </span>
                                                                            <span className="text-sm font-medium text-slate-900 dark:text-white">
                                                                                Study {studyIndex + 1}
                                                                            </span>
                                                                        </div>
                                                                        <span className="text-xs text-slate-500 font-mono truncate max-w-[150px]" title={study.studyInstanceUid}>
                                                                            {study.studyInstanceUid?.substring(0, 20)}...
                                                                        </span>
                                                                    </div>
                                                                </div>

                                                                {/* Study Content */}
                                                                <div className="p-4">
                                                                    {study.findings && (
                                                                        <div className="mb-3">
                                                                            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">Findings:</span>
                                                                            <p className="text-sm text-slate-700 dark:text-slate-300 mt-1 whitespace-pre-wrap">
                                                                                {study.findings}
                                                                            </p>
                                                                        </div>
                                                                    )}

                                                                    {/* Series List */}
                                                                    <div>
                                                                        <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">
                                                                            Series ({study.series?.length || 0}):
                                                                        </span>

                                                                        <div className="mt-2 space-y-2">
                                                                            {study.series?.map((series, seriesIndex) => (
                                                                                <div
                                                                                    key={series.id || seriesIndex}
                                                                                    className="bg-slate-50 dark:bg-slate-800 rounded p-3 text-sm"
                                                                                >
                                                                                    <div className="flex items-start justify-between">
                                                                                        <div className="flex-1 min-w-0">
                                                                                            <div className="flex items-center gap-2">
                                                                                                <span className="px-1.5 py-0.5 text-xs font-mono rounded bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                                                                                                    {series.modality || 'UNK'}
                                                                                                </span>
                                                                                                <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                                                                                                    {series.seriesDescription || 'No Description'}
                                                                                                </span>
                                                                                            </div>
                                                                                            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono truncate" title={series.seriesInstanceUid}>
                                                                                                UID: {series.seriesInstanceUid?.substring(0, 30)}...
                                                                                            </div>
                                                                                        </div>
                                                                                    </div>

                                                                                    <div className="mt-2 flex flex-wrap gap-2 text-xs">
                                                                                        <span className="px-2 py-1 rounded bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300">
                                                                                            Frames: {series.startFrame} - {series.endFrame}
                                                                                        </span>
                                                                                        {series.stepFrame > 1 && (
                                                                                            <span className="px-2 py-1 rounded bg-purple-50 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300">
                                                                                                Step: {series.stepFrame}
                                                                                            </span>
                                                                                        )}
                                                                                        <span className="px-2 py-1 rounded bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-300">
                                                                                            Selected: {series.selectedFrameCount} images
                                                                                        </span>
                                                                                        {series.redactionCount > 0 && (
                                                                                            <span className="px-2 py-1 rounded bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-300">
                                                                                                {series.redactionCount} redaction{series.redactionCount !== 1 ? 's' : ''}
                                                                                            </span>
                                                                                        )}
                                                                                    </div>
                                                                                </div>
                                                                            ))}
                                                                        </div>
                                                                    </div>

                                                                    {/* Inline download accordion — only shown when originals are available for this study */}
                                                                    {studySeriesEntries.length > 0 && (
                                                                        <StudyOriginalsAccordion seriesEntries={studySeriesEntries} />
                                                                    )}
                                                                </div>
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            </div>

                                            {/* Fallback download section for cases without stored study IDs */}
                                            {originals && caseDetail.studies?.length > 0 && !caseDetail.studies.some(s => s.radiopaediaStudyId) && (
                                                <StudyOriginalsAccordion
                                                    seriesEntries={Object.values(originals.original_file_urls_by_study || {}).flat()}
                                                />
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </Transition.Child>
                </div>
            </div>
        </Transition>
    );
};

export default CaseDetailDrawer;