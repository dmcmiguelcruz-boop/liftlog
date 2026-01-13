import { useState, useEffect, useRef } from 'react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

const STORAGE_KEY = 'liftlog-sessions';
const EXERCISES_KEY = 'liftlog-exercises';
const TEMPLATES_KEY = 'liftlog-templates';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const COMMON_EXERCISES = [
  'Bench Press', 'Squat', 'Deadlift', 'Overhead Press', 'Barbell Row',
  'Pull-ups', 'Dips', 'Leg Press', 'Romanian Deadlift', 'Lunges',
  'Lat Pulldown', 'Cable Row', 'Dumbbell Curl', 'Tricep Pushdown',
  'Leg Curl', 'Leg Extension', 'Calf Raise', 'Face Pull', 'Lateral Raise',
  'Incline Bench Press', 'Front Squat', 'Hip Thrust', 'Chest Fly', 'Shrugs'
];

// localStorage helpers
const storage = {
  get: (key) => {
    try {
      const item = localStorage.getItem(key);
      return item ? JSON.parse(item) : null;
    } catch (e) {
      return null;
    }
  },
  set: (key, value) => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      return false;
    }
  }
};

export default function App() {
  const [sessions, setSessions] = useState([]);
  const [savedExercises, setSavedExercises] = useState({});
  const [templates, setTemplates] = useState([]);
  const [currentView, setCurrentView] = useState('home');
  const [activeSession, setActiveSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [exerciseName, setExerciseName] = useState('');
  const [sets, setSets] = useState([{ weight: '', reps: '', rpe: '' }]);
  const [showExerciseDropdown, setShowExerciseDropdown] = useState(false);
  const [selectedExercise, setSelectedExercise] = useState(null);
  const [sessionNotes, setSessionNotes] = useState('');
  const [exerciseNotes, setExerciseNotes] = useState('');
  
  const [restTime, setRestTime] = useState(90);
  const [restRemaining, setRestRemaining] = useState(0);
  const [isResting, setIsResting] = useState(false);
  const timerRef = useRef(null);
  
  const [showTemplateModal, setShowTemplateModal] = useState(false);
  const [templateName, setTemplateName] = useState('');
  
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [calendarOpen, setCalendarOpen] = useState(false);

  useEffect(() => {
    loadData();
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  useEffect(() => {
    if (isResting && restRemaining > 0) {
      timerRef.current = setInterval(() => {
        setRestRemaining(prev => {
          if (prev <= 1) {
            setIsResting(false);
            // Vibrate if supported
            if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isResting, restRemaining]);

  const loadData = () => {
    const existingSessions = storage.get(STORAGE_KEY);
    const existingExercises = storage.get(EXERCISES_KEY);
    const existingTemplates = storage.get(TEMPLATES_KEY);

    if (existingSessions?.length > 0) {
      setSessions(existingSessions);
      setSavedExercises(existingExercises || {});
      setTemplates(existingTemplates || []);
    } else {
      // Load sample data for first-time users
      const sampleData = generateSampleData();
      setSessions(sampleData.sessions);
      setSavedExercises(sampleData.savedExercises);
      setTemplates(sampleData.templates);
      storage.set(STORAGE_KEY, sampleData.sessions);
      storage.set(EXERCISES_KEY, sampleData.savedExercises);
      storage.set(TEMPLATES_KEY, sampleData.templates);
    }
    
    setLoading(false);
  };

  const generateSampleData = () => {
    const now = new Date();
    const sessionDates = [];
    
    for (let week = 0; week < 6; week++) {
      const weekStart = new Date(now);
      weekStart.setDate(now.getDate() - (week * 7) - now.getDay() + 1);
      
      if (week === 0) {
        sessionDates.push(new Date(weekStart));
        const wed = new Date(weekStart); wed.setDate(wed.getDate() + 2);
        if (wed <= now) sessionDates.push(wed);
      } else {
        sessionDates.push(new Date(weekStart));
        const wed = new Date(weekStart); wed.setDate(wed.getDate() + 2);
        sessionDates.push(wed);
        const fri = new Date(weekStart); fri.setDate(fri.getDate() + 4);
        sessionDates.push(fri);
        if (week % 2 === 0) {
          const sat = new Date(weekStart); sat.setDate(sat.getDate() + 5);
          sessionDates.push(sat);
        }
      }
    }

    sessionDates.sort((a, b) => a - b);

    const exerciseProgress = {
      'Bench Press': { startWeight: 60, increment: 2.5, sets: 4, reps: [8, 8, 6, 6] },
      'Squat': { startWeight: 80, increment: 5, sets: 4, reps: [6, 6, 5, 5] },
      'Deadlift': { startWeight: 100, increment: 5, sets: 3, reps: [5, 5, 3] },
      'Overhead Press': { startWeight: 40, increment: 2.5, sets: 4, reps: [8, 8, 6, 6] },
      'Barbell Row': { startWeight: 50, increment: 2.5, sets: 4, reps: [8, 8, 8, 6] },
      'Romanian Deadlift': { startWeight: 60, increment: 5, sets: 3, reps: [10, 10, 8] },
      'Lat Pulldown': { startWeight: 50, increment: 2.5, sets: 3, reps: [12, 10, 10] },
      'Dumbbell Curl': { startWeight: 12, increment: 1, sets: 3, reps: [12, 10, 10] },
      'Tricep Pushdown': { startWeight: 25, increment: 2.5, sets: 3, reps: [12, 12, 10] },
      'Leg Press': { startWeight: 120, increment: 10, sets: 3, reps: [12, 10, 10] },
      'Incline Bench Press': { startWeight: 50, increment: 2.5, sets: 3, reps: [10, 8, 8] },
      'Face Pull': { startWeight: 20, increment: 2.5, sets: 3, reps: [15, 15, 12] },
      'Lateral Raise': { startWeight: 8, increment: 1, sets: 3, reps: [15, 12, 12] },
      'Leg Curl': { startWeight: 40, increment: 5, sets: 3, reps: [12, 10, 10] },
      'Calf Raise': { startWeight: 60, increment: 5, sets: 3, reps: [15, 15, 12] },
    };

    const pushExercises = ['Bench Press', 'Overhead Press', 'Incline Bench Press', 'Tricep Pushdown', 'Lateral Raise'];
    const pullExercises = ['Deadlift', 'Barbell Row', 'Lat Pulldown', 'Dumbbell Curl', 'Face Pull'];
    const legExercises = ['Squat', 'Romanian Deadlift', 'Leg Press', 'Leg Curl', 'Calf Raise'];

    const workoutTypes = [
      { name: 'Push', exercises: pushExercises },
      { name: 'Pull', exercises: pullExercises },
      { name: 'Legs', exercises: legExercises },
    ];

    const sessions = [];
    const sessionNotes = [
      'Felt strong today!', 'A bit tired but pushed through', 'Great pump, energy was high',
      'Slightly sore from last session', 'PR attempt went well', 'Quick session, focused on compounds',
      'Added extra set on main lift', '', 'Sleep was bad, still got it done', 'Best session this week',
    ];

    sessionDates.forEach((date, index) => {
      const workoutType = workoutTypes[index % 3];
      const weekNumber = Math.floor(index / 3);
      
      const exercises = workoutType.exercises.map((exName, exIndex) => {
        const config = exerciseProgress[exName];
        const progressMultiplier = Math.floor(weekNumber / 2);
        const currentWeight = config.startWeight + (config.increment * progressMultiplier);
        const weightVariation = (Math.random() > 0.7) ? config.increment : 0;
        
        const sets = config.reps.map((targetReps, setIndex) => {
          const actualReps = setIndex === config.reps.length - 1 && Math.random() > 0.6 
            ? targetReps - 1 : targetReps;
          const rpe = 7 + Math.random() * 2.5;
          
          return {
            weight: currentWeight + weightVariation,
            reps: Math.max(actualReps, 1),
            rpe: Math.round(rpe * 2) / 2
          };
        });

        const isPR = weekNumber >= 4 && exIndex === 0 && Math.random() > 0.5;

        return {
          id: date.getTime() + exIndex,
          name: exName,
          sets,
          notes: exIndex === 0 && Math.random() > 0.7 ? 'Focused on form' : '',
          isPR
        };
      });

      sessions.push({
        id: date.getTime(),
        date: date.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }),
        timestamp: date.toISOString(),
        exercises,
        notes: sessionNotes[index % sessionNotes.length]
      });
    });

    sessions.reverse();

    const savedExercises = {};
    Object.keys(exerciseProgress).forEach(exName => {
      const config = exerciseProgress[exName];
      const latestWeight = config.startWeight + (config.increment * 2);
      savedExercises[exName.toLowerCase()] = {
        name: exName,
        sets: config.reps.map(reps => ({ weight: latestWeight, reps, rpe: 8 })),
        notes: ''
      };
    });

    const templates = [
      { id: 1, name: 'Push Day', exercises: pushExercises },
      { id: 2, name: 'Pull Day', exercises: pullExercises },
      { id: 3, name: 'Leg Day', exercises: legExercises },
    ];

    return { sessions, savedExercises, templates };
  };

  const saveSessions = (newSessions) => {
    setSessions(newSessions);
    storage.set(STORAGE_KEY, newSessions);
  };

  const saveExercises = (newExercises) => {
    setSavedExercises(newExercises);
    storage.set(EXERCISES_KEY, newExercises);
  };

  const saveTemplates = (newTemplates) => {
    setTemplates(newTemplates);
    storage.set(TEMPLATES_KEY, newTemplates);
  };

  const calculate1RM = (weight, reps) => {
    if (reps === 1) return weight;
    if (reps > 12) return Math.round(weight * (1 + reps / 30));
    return Math.round(weight * (36 / (37 - reps)));
  };

  const getExercisePR = (exerciseName) => {
    let maxWeight = 0;
    let max1RM = 0;
    
    sessions.forEach(session => {
      session.exercises.forEach(ex => {
        if (ex.name.toLowerCase() === exerciseName.toLowerCase()) {
          ex.sets.forEach(set => {
            if (set.weight > maxWeight) maxWeight = set.weight;
            const est1RM = calculate1RM(set.weight, set.reps);
            if (est1RM > max1RM) max1RM = est1RM;
          });
        }
      });
    });
    
    return { maxWeight, max1RM };
  };

  const isPR = (exerciseName, weight, reps) => {
    const { maxWeight, max1RM } = getExercisePR(exerciseName);
    const current1RM = calculate1RM(weight, reps);
    return weight > maxWeight || current1RM > max1RM;
  };

  const getSessionsForMonth = (month, year) => {
    return sessions.filter(session => {
      const date = new Date(session.timestamp);
      return date.getMonth() === month && date.getFullYear() === year;
    });
  };

  const getDaysInMonth = (month, year) => new Date(year, month + 1, 0).getDate();

  const getSessionDates = (month, year) => {
    const monthSessions = getSessionsForMonth(month, year);
    return monthSessions.reduce((acc, session) => {
      const day = new Date(session.timestamp).getDate();
      acc[day] = session;
      return acc;
    }, {});
  };

  const getAvailableYears = () => {
    const years = new Set(sessions.map(s => new Date(s.timestamp).getFullYear()));
    years.add(new Date().getFullYear());
    return Array.from(years).sort((a, b) => b - a);
  };

  const startNewSession = (template = null) => {
    const now = new Date();
    const newSession = {
      id: Date.now(),
      date: now.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }),
      timestamp: now.toISOString(),
      exercises: [],
      notes: ''
    };
    
    setActiveSession(newSession);
    setSessionNotes('');
    setCurrentView('session');
  };

  const startRestTimer = () => {
    setRestRemaining(restTime);
    setIsResting(true);
  };

  const stopRestTimer = () => {
    setIsResting(false);
    setRestRemaining(0);
  };

  const selectExercise = (name) => {
    setExerciseName(name);
    setShowExerciseDropdown(false);
    
    if (savedExercises[name.toLowerCase()]) {
      const prevSets = savedExercises[name.toLowerCase()].sets;
      setSets(prevSets.map(s => ({ weight: s.weight.toString(), reps: s.reps.toString(), rpe: s.rpe?.toString() || '' })));
      setExerciseNotes(savedExercises[name.toLowerCase()].notes || '');
    }
  };

  const getFilteredExercises = () => {
    const query = exerciseName.toLowerCase();
    const saved = Object.keys(savedExercises).filter(name => name.includes(query));
    const common = COMMON_EXERCISES
      .filter(name => name.toLowerCase().includes(query) && !saved.includes(name.toLowerCase()))
      .map(name => ({ name, isCommon: true }));
    
    return [
      ...saved.map(name => ({ name: savedExercises[name].name, isCommon: false })),
      ...common
    ].slice(0, 8);
  };

  const addExercise = () => {
    if (!exerciseName.trim()) return;
    
    const validSets = sets.filter(s => s.weight && s.reps);
    if (validSets.length === 0) return;

    const formattedSets = validSets.map(s => ({
      weight: parseFloat(s.weight),
      reps: parseInt(s.reps),
      rpe: s.rpe ? parseFloat(s.rpe) : null
    }));

    const hasPR = formattedSets.some(s => isPR(exerciseName, s.weight, s.reps));

    const exercise = {
      id: Date.now(),
      name: exerciseName.trim(),
      sets: formattedSets,
      notes: exerciseNotes,
      isPR: hasPR
    };

    setActiveSession(prev => ({
      ...prev,
      exercises: [...prev.exercises, exercise]
    }));

    const newSavedExercises = {
      ...savedExercises,
      [exerciseName.trim().toLowerCase()]: {
        name: exerciseName.trim(),
        sets: formattedSets,
        notes: exerciseNotes
      }
    };
    saveExercises(newSavedExercises);

    setExerciseName('');
    setSets([{ weight: '', reps: '', rpe: '' }]);
    setExerciseNotes('');
    startRestTimer();
  };

  const addSet = () => setSets(prev => [...prev, { weight: '', reps: '', rpe: '' }]);

  const duplicateLastSet = () => {
    if (sets.length > 0) {
      const lastSet = sets[sets.length - 1];
      setSets(prev => [...prev, { ...lastSet }]);
    }
  };

  const updateSet = (index, field, value) => {
    setSets(prev => prev.map((set, i) => i === index ? { ...set, [field]: value } : set));
  };

  const removeSet = (index) => {
    if (sets.length > 1) setSets(prev => prev.filter((_, i) => i !== index));
  };

  const removeExercise = (exerciseId) => {
    setActiveSession(prev => ({
      ...prev,
      exercises: prev.exercises.filter(e => e.id !== exerciseId)
    }));
  };

  const finishSession = () => {
    if (activeSession.exercises.length === 0) {
      setActiveSession(null);
      setCurrentView('home');
      return;
    }
    
    const sessionWithNotes = { ...activeSession, notes: sessionNotes };
    const newSessions = [sessionWithNotes, ...sessions];
    saveSessions(newSessions);
    setActiveSession(null);
    setSessionNotes('');
    setCurrentView('home');
  };

  const saveAsTemplate = () => {
    if (!templateName.trim() || activeSession.exercises.length === 0) return;
    
    const template = {
      id: Date.now(),
      name: templateName.trim(),
      exercises: activeSession.exercises.map(ex => ex.name)
    };
    
    saveTemplates([...templates, template]);
    setTemplateName('');
    setShowTemplateModal(false);
  };

  const deleteTemplate = (templateId) => {
    saveTemplates(templates.filter(t => t.id !== templateId));
  };

  const deleteSession = (sessionId) => {
    saveSessions(sessions.filter(s => s.id !== sessionId));
  };

  const viewSession = (session) => {
    setActiveSession(session);
    setCurrentView('view');
  };

  const getAllExercises = () => {
    const exerciseMap = {};
    sessions.forEach(session => {
      session.exercises.forEach(ex => {
        const key = ex.name.toLowerCase();
        if (!exerciseMap[key]) exerciseMap[key] = { name: ex.name, count: 0 };
        exerciseMap[key].count++;
      });
    });
    return Object.values(exerciseMap).sort((a, b) => b.count - a.count);
  };

  const getExerciseHistory = (exerciseName) => {
    const history = [];
    const sortedSessions = [...sessions].sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
    
    sortedSessions.forEach(session => {
      session.exercises.forEach(ex => {
        if (ex.name.toLowerCase() === exerciseName.toLowerCase()) {
          const maxWeight = Math.max(...ex.sets.map(s => s.weight));
          const totalVolume = ex.sets.reduce((acc, s) => acc + (s.weight * s.reps), 0);
          const totalReps = ex.sets.reduce((acc, s) => acc + s.reps, 0);
          const best1RM = Math.max(...ex.sets.map(s => calculate1RM(s.weight, s.reps)));
          
          history.push({
            date: new Date(session.timestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
            fullDate: session.date,
            maxWeight, totalVolume, totalReps, best1RM,
            sets: ex.sets,
            numSets: ex.sets.length,
            isPR: ex.isPR
          });
        }
      });
    });
    
    return history;
  };

  const getWeeklyStats = () => {
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
    
    const weekSessions = sessions.filter(s => new Date(s.timestamp) >= oneWeekAgo);
    const totalSets = weekSessions.reduce((acc, s) => acc + s.exercises.reduce((a, ex) => a + ex.sets.length, 0), 0);
    const totalVolume = weekSessions.reduce((acc, s) => 
      acc + s.exercises.reduce((a, ex) => a + ex.sets.reduce((v, set) => v + (set.weight * set.reps), 0), 0), 0);
    
    return { sessions: weekSessions.length, sets: totalSets, volume: totalVolume };
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const clearAllData = () => {
    if (confirm('Are you sure you want to delete all data? This cannot be undone.')) {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(EXERCISES_KEY);
      localStorage.removeItem(TEMPLATES_KEY);
      setSessions([]);
      setSavedExercises({});
      setTemplates([]);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-900 text-white flex items-center justify-center">
        <div className="text-zinc-400">Loading...</div>
      </div>
    );
  }

  // Exercise Progression View
  if (currentView === 'exercise-detail' && selectedExercise) {
    const history = getExerciseHistory(selectedExercise);
    const latestSession = history[history.length - 1];
    const firstSession = history[0];
    const { maxWeight, max1RM } = getExercisePR(selectedExercise);
    const weightProgress = latestSession && firstSession ? latestSession.maxWeight - firstSession.maxWeight : 0;

    return (
      <div className="min-h-screen bg-zinc-900 text-white p-4 pb-8">
        <div className="max-w-lg mx-auto">
          <button onClick={() => { setSelectedExercise(null); setCurrentView('exercises'); }} className="text-zinc-400 hover:text-white mb-4 transition-colors">← Back</button>
          <h1 className="text-2xl font-bold mb-1">{selectedExercise}</h1>
          <p className="text-zinc-400 text-sm mb-6">{history.length} session{history.length !== 1 ? 's' : ''} recorded</p>

          {history.length > 0 && (
            <>
              <div className="grid grid-cols-2 gap-3 mb-4">
                <div className="bg-zinc-800 rounded-xl p-3 border border-zinc-700 text-center">
                  <p className="text-xs text-zinc-400 mb-1">🏆 PR Weight</p>
                  <p className="text-xl font-bold text-amber-400">{maxWeight} kg</p>
                </div>
                <div className="bg-zinc-800 rounded-xl p-3 border border-zinc-700 text-center">
                  <p className="text-xs text-zinc-400 mb-1">📊 Est. 1RM</p>
                  <p className="text-xl font-bold text-purple-400">{max1RM} kg</p>
                </div>
                <div className="bg-zinc-800 rounded-xl p-3 border border-zinc-700 text-center">
                  <p className="text-xs text-zinc-400 mb-1">📈 Progress</p>
                  <p className={`text-xl font-bold ${weightProgress >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                    {weightProgress >= 0 ? '+' : ''}{weightProgress} kg
                  </p>
                </div>
                <div className="bg-zinc-800 rounded-xl p-3 border border-zinc-700 text-center">
                  <p className="text-xs text-zinc-400 mb-1">🎯 Latest</p>
                  <p className="text-xl font-bold">{latestSession?.maxWeight} kg</p>
                </div>
              </div>

              <div className="bg-zinc-800 rounded-xl p-4 border border-zinc-700 mb-4">
                <h3 className="text-sm font-medium text-zinc-300 mb-3">Weight Progression</h3>
                <div className="h-48">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={history}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#3f3f46" />
                      <XAxis dataKey="date" stroke="#71717a" fontSize={10} tickLine={false} />
                      <YAxis stroke="#71717a" fontSize={10} tickLine={false} domain={['dataMin - 5', 'dataMax + 5']} unit=" kg" />
                      <Tooltip contentStyle={{ backgroundColor: '#27272a', border: '1px solid #3f3f46', borderRadius: '8px', fontSize: '12px' }} />
                      <Line type="monotone" dataKey="maxWeight" stroke="#10b981" strokeWidth={2} dot={{ fill: '#10b981', strokeWidth: 0, r: 4 }} name="Max Weight (kg)" />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="bg-zinc-800 rounded-xl p-4 border border-zinc-700 mb-4">
                <h3 className="text-sm font-medium text-zinc-300 mb-3">Estimated 1RM Progression</h3>
                <div className="h-48">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={history}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#3f3f46" />
                      <XAxis dataKey="date" stroke="#71717a" fontSize={10} tickLine={false} />
                      <YAxis stroke="#71717a" fontSize={10} tickLine={false} />
                      <Tooltip contentStyle={{ backgroundColor: '#27272a', border: '1px solid #3f3f46', borderRadius: '8px', fontSize: '12px' }} />
                      <Line type="monotone" dataKey="best1RM" stroke="#a855f7" strokeWidth={2} dot={{ fill: '#a855f7', strokeWidth: 0, r: 4 }} name="Est. 1RM (kg)" />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-medium text-zinc-300 mb-3">All Sessions</h3>
                <div className="space-y-2">
                  {[...history].reverse().map((entry, idx) => (
                    <div key={idx} className="bg-zinc-800 rounded-xl p-3 border border-zinc-700">
                      <div className="flex justify-between items-start mb-2">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-medium">{entry.fullDate}</p>
                          {entry.isPR && <span className="text-xs bg-amber-500/20 text-amber-400 px-2 py-0.5 rounded">PR</span>}
                        </div>
                        <span className="text-emerald-400 text-sm font-medium">{entry.maxWeight} kg</span>
                      </div>
                      <div className="space-y-1">
                        {entry.sets.map((set, setIdx) => (
                          <div key={setIdx} className="text-xs text-zinc-400 flex items-center gap-2">
                            <span>Set {setIdx + 1}: {set.weight} kg × {set.reps} reps</span>
                            {set.rpe && <span className="text-zinc-500">@ RPE {set.rpe}</span>}
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  // Exercises List View
  if (currentView === 'exercises') {
    const allExercises = getAllExercises();

    return (
      <div className="min-h-screen bg-zinc-900 text-white p-4">
        <div className="max-w-lg mx-auto">
          <button onClick={() => setCurrentView('home')} className="text-zinc-400 hover:text-white mb-4 transition-colors">← Back</button>
          <h1 className="text-2xl font-bold mb-1">My Exercises</h1>
          <p className="text-zinc-400 text-sm mb-6">Track your progression for each exercise</p>

          {allExercises.length === 0 ? (
            <div className="text-center py-12 text-zinc-500">
              <p>No exercises yet.</p>
              <p className="text-sm mt-1">Start logging workouts to see your exercises here!</p>
            </div>
          ) : (
            <div className="space-y-2">
              {allExercises.map(exercise => {
                const { maxWeight, max1RM } = getExercisePR(exercise.name);
                return (
                  <button
                    key={exercise.name}
                    onClick={() => { setSelectedExercise(exercise.name); setCurrentView('exercise-detail'); }}
                    className="w-full bg-zinc-800 rounded-xl p-4 border border-zinc-700 text-left hover:border-zinc-600 transition-colors"
                  >
                    <div className="flex justify-between items-center">
                      <div>
                        <h3 className="font-semibold">{exercise.name}</h3>
                        <p className="text-xs text-zinc-400 mt-1">{exercise.count} session{exercise.count !== 1 ? 's' : ''}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-amber-400 font-bold">{maxWeight} kg</p>
                        <p className="text-xs text-zinc-400">1RM: {max1RM} kg</p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }

  // Home View
  if (currentView === 'home') {
    const sessionDates = getSessionDates(selectedMonth, selectedYear);
    const daysInMonth = getDaysInMonth(selectedMonth, selectedYear);
    const firstDayOfMonth = new Date(selectedYear, selectedMonth, 1).getDay();
    const weeklyStats = getWeeklyStats();
    
    return (
      <div className="min-h-screen bg-zinc-900 text-white p-4 pb-8">
        <div className="max-w-lg mx-auto">
          <div className="text-center mb-4">
            <h1 className="text-3xl font-bold mb-1">💪 Lift Log</h1>
            <p className="text-zinc-400 text-sm">Track your weightlifting progress</p>
          </div>

          <div className="grid grid-cols-3 gap-2 mb-4">
            <div className="bg-zinc-800 rounded-lg p-3 border border-zinc-700 text-center">
              <p className="text-lg font-bold text-emerald-400">{weeklyStats.sessions}</p>
              <p className="text-xs text-zinc-400">This Week</p>
            </div>
            <div className="bg-zinc-800 rounded-lg p-3 border border-zinc-700 text-center">
              <p className="text-lg font-bold text-purple-400">{weeklyStats.sets}</p>
              <p className="text-xs text-zinc-400">Total Sets</p>
            </div>
            <div className="bg-zinc-800 rounded-lg p-3 border border-zinc-700 text-center">
              <p className="text-lg font-bold text-amber-400">{(weeklyStats.volume / 1000).toFixed(1)}k</p>
              <p className="text-xs text-zinc-400">Volume (kg)</p>
            </div>
          </div>

          <div className="bg-zinc-800 rounded-xl p-4 border border-zinc-700 mb-4">
            <div className="flex items-center justify-between mb-4">
              <button onClick={() => { if (selectedMonth === 0) { setSelectedMonth(11); setSelectedYear(prev => prev - 1); } else { setSelectedMonth(prev => prev - 1); } }} className="p-2 hover:bg-zinc-700 rounded-lg transition-colors">←</button>
              
              <div className="relative">
                <button onClick={() => setCalendarOpen(!calendarOpen)} className="flex items-center gap-2 px-4 py-2 bg-zinc-700 hover:bg-zinc-600 rounded-lg transition-colors">
                  <span className="font-semibold">{MONTHS[selectedMonth]} {selectedYear}</span>
                  <span className="text-xs">{calendarOpen ? '▲' : '▼'}</span>
                </button>
                
                {calendarOpen && (
                  <div className="absolute top-full mt-2 left-1/2 -translate-x-1/2 bg-zinc-700 rounded-xl shadow-xl border border-zinc-600 p-3 z-10 w-64">
                    <div className="grid grid-cols-3 gap-1 mb-3">
                      {MONTHS.map((month, idx) => (
                        <button key={month} onClick={() => setSelectedMonth(idx)} className={`text-xs py-2 px-1 rounded transition-colors ${idx === selectedMonth ? 'bg-emerald-600 text-white' : 'hover:bg-zinc-600'}`}>
                          {month.slice(0, 3)}
                        </button>
                      ))}
                    </div>
                    <div className="flex gap-2 justify-center border-t border-zinc-600 pt-3">
                      {getAvailableYears().map(year => (
                        <button key={year} onClick={() => { setSelectedYear(year); setCalendarOpen(false); }} className={`text-sm py-1 px-3 rounded transition-colors ${year === selectedYear ? 'bg-emerald-600 text-white' : 'hover:bg-zinc-600'}`}>
                          {year}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              
              <button onClick={() => { if (selectedMonth === 11) { setSelectedMonth(0); setSelectedYear(prev => prev + 1); } else { setSelectedMonth(prev => prev + 1); } }} className="p-2 hover:bg-zinc-700 rounded-lg transition-colors">→</button>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center text-xs mb-2">
              {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(day => (
                <div key={day} className="text-zinc-500 py-1">{day}</div>
              ))}
            </div>
            
            <div className="grid grid-cols-7 gap-1">
              {Array.from({ length: firstDayOfMonth }).map((_, i) => <div key={`empty-${i}`} />)}
              {Array.from({ length: daysInMonth }).map((_, i) => {
                const day = i + 1;
                const session = sessionDates[day];
                const isToday = day === new Date().getDate() && selectedMonth === new Date().getMonth() && selectedYear === new Date().getFullYear();
                
                return (
                  <button
                    key={day}
                    onClick={() => session && viewSession(session)}
                    disabled={!session}
                    className={`aspect-square rounded-lg text-sm flex items-center justify-center transition-colors
                      ${session ? 'bg-emerald-600 hover:bg-emerald-500 cursor-pointer font-medium' : 'text-zinc-500'}
                      ${isToday && !session ? 'ring-1 ring-zinc-500' : ''}`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
            
            <div className="mt-3 text-center text-xs text-zinc-400">
              {Object.keys(sessionDates).length} session{Object.keys(sessionDates).length !== 1 ? 's' : ''} this month
            </div>
          </div>

          <button onClick={() => startNewSession()} className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-4 px-6 rounded-xl mb-3 transition-colors active:scale-98">
            Start New Session
          </button>

          {templates.length > 0 && (
            <div className="mb-3">
              <p className="text-xs text-zinc-400 mb-2">Quick Start from Template:</p>
              <div className="flex flex-wrap gap-2">
                {templates.map(template => (
                  <button key={template.id} onClick={() => startNewSession(template)} className="bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 px-3 py-2 rounded-lg text-sm transition-colors flex items-center gap-2">
                    <span>{template.name}</span>
                    <span onClick={(e) => { e.stopPropagation(); deleteTemplate(template.id); }} className="text-zinc-500 hover:text-red-400">✕</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <button onClick={() => setCurrentView('exercises')} className="w-full bg-zinc-800 hover:bg-zinc-700 text-white font-semibold py-3 px-6 rounded-xl mb-4 transition-colors border border-zinc-700 flex items-center justify-center gap-2">
            <span>📊</span> View Exercise Progression
          </button>

          <div>
            <h2 className="text-lg font-semibold mb-3 text-zinc-300">Recent Sessions</h2>
            
            {sessions.length === 0 ? (
              <div className="text-center py-8 text-zinc-500">
                <p>No sessions yet.</p>
                <p className="text-sm mt-1">Start your first workout!</p>
              </div>
            ) : (
              <div className="space-y-2">
                {sessions.slice(0, 5).map(session => (
                  <div key={session.id} className="bg-zinc-800 rounded-xl p-3 border border-zinc-700">
                    <div className="flex justify-between items-start">
                      <div className="flex-1 cursor-pointer" onClick={() => viewSession(session)}>
                        <p className="font-medium text-sm">{session.date}</p>
                        <p className="text-xs text-zinc-400 mt-1">
                          {session.exercises.length} exercise{session.exercises.length !== 1 ? 's' : ''} · {session.exercises.reduce((acc, ex) => acc + ex.sets.length, 0)} sets
                        </p>
                        {session.exercises.some(ex => ex.isPR) && (
                          <span className="text-xs bg-amber-500/20 text-amber-400 px-2 py-0.5 rounded mt-1 inline-block">PR Day!</span>
                        )}
                      </div>
                      <button onClick={(e) => { e.stopPropagation(); deleteSession(session.id); }} className="text-zinc-500 hover:text-red-400 p-1 transition-colors text-sm">✕</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <button onClick={clearAllData} className="w-full mt-6 text-zinc-500 hover:text-red-400 text-xs py-2 transition-colors">
            Clear All Data
          </button>
        </div>
      </div>
    );
  }

  // View Session
  if (currentView === 'view') {
    const totalVolume = activeSession.exercises.reduce((acc, ex) => acc + ex.sets.reduce((a, s) => a + (s.weight * s.reps), 0), 0);

    return (
      <div className="min-h-screen bg-zinc-900 text-white p-4">
        <div className="max-w-lg mx-auto">
          <button onClick={() => { setActiveSession(null); setCurrentView('home'); }} className="text-zinc-400 hover:text-white mb-4 transition-colors">← Back</button>

          <h1 className="text-xl font-bold mb-1">{activeSession.date}</h1>
          <p className="text-zinc-400 text-sm mb-2">
            {activeSession.exercises.length} exercises · {activeSession.exercises.reduce((acc, ex) => acc + ex.sets.length, 0)} sets · {totalVolume.toLocaleString()} kg total
          </p>
          
          {activeSession.notes && (
            <div className="bg-zinc-800 rounded-lg p-3 border border-zinc-700 mb-4">
              <p className="text-xs text-zinc-400 mb-1">Session Notes</p>
              <p className="text-sm">{activeSession.notes}</p>
            </div>
          )}

          <div className="space-y-3">
            {activeSession.exercises.map(exercise => (
              <div key={exercise.id} className="bg-zinc-800 rounded-xl p-4 border border-zinc-700">
                <div className="flex items-center gap-2 mb-3">
                  <h3 className="font-semibold">{exercise.name}</h3>
                  {exercise.isPR && <span className="text-xs bg-amber-500/20 text-amber-400 px-2 py-0.5 rounded">PR</span>}
                </div>
                <div className="space-y-2">
                  {exercise.sets.map((set, idx) => (
                    <div key={idx} className="flex items-center gap-4 text-sm">
                      <span className="text-zinc-500 w-14">Set {idx + 1}</span>
                      <span className="text-emerald-400 font-medium">{set.weight} kg</span>
                      <span className="text-zinc-400">×</span>
                      <span>{set.reps} reps</span>
                      {set.rpe && <span className="text-zinc-500 text-xs">@ RPE {set.rpe}</span>}
                    </div>
                  ))}
                </div>
                {exercise.notes && <p className="text-xs text-zinc-400 mt-2 pt-2 border-t border-zinc-700">{exercise.notes}</p>}
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Active Session
  return (
    <div className="min-h-screen bg-zinc-900 text-white p-4 pb-32">
      <div className="max-w-lg mx-auto">
        <div className="flex justify-between items-center mb-4">
          <div>
            <h1 className="text-xl font-bold">Current Session</h1>
            <p className="text-zinc-400 text-sm">{activeSession.date}</p>
          </div>
          <div className="flex gap-2">
            <button onClick={() => setShowTemplateModal(true)} className="bg-zinc-700 hover:bg-zinc-600 px-3 py-2 rounded-lg text-sm transition-colors" title="Save as template">💾</button>
            <button onClick={finishSession} className="bg-emerald-600 hover:bg-emerald-500 px-4 py-2 rounded-lg font-medium transition-colors">Finish</button>
          </div>
        </div>

        <div className="bg-zinc-800 rounded-xl p-3 border border-zinc-700 mb-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="text-sm text-zinc-400">Rest Timer</span>
              {!isResting && (
                <div className="flex items-center gap-1">
                  {[60, 90, 120, 180].map(time => (
                    <button key={time} onClick={() => setRestTime(time)} className={`px-2 py-1 rounded text-xs transition-colors ${restTime === time ? 'bg-emerald-600' : 'bg-zinc-700 hover:bg-zinc-600'}`}>
                      {time}s
                    </button>
                  ))}
                </div>
              )}
            </div>
            {isResting ? (
              <div className="flex items-center gap-3">
                <span className={`text-2xl font-mono font-bold ${restRemaining <= 10 ? 'text-red-400' : 'text-emerald-400'}`}>{formatTime(restRemaining)}</span>
                <button onClick={stopRestTimer} className="text-zinc-400 hover:text-white text-sm">Skip</button>
              </div>
            ) : (
              <button onClick={startRestTimer} className="bg-zinc-700 hover:bg-zinc-600 px-3 py-1 rounded text-sm transition-colors">Start</button>
            )}
          </div>
        </div>

        {activeSession.exercises.length > 0 && (
          <div className="mb-4">
            <h2 className="text-xs font-medium text-zinc-400 uppercase tracking-wide mb-2">Logged Exercises</h2>
            <div className="space-y-2">
              {activeSession.exercises.map(exercise => (
                <div key={exercise.id} className="bg-zinc-800 rounded-xl p-3 border border-zinc-700">
                  <div className="flex justify-between items-start">
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-sm">{exercise.name}</h3>
                      {exercise.isPR && <span className="text-xs bg-amber-500/20 text-amber-400 px-2 py-0.5 rounded">PR!</span>}
                    </div>
                    <button onClick={() => removeExercise(exercise.id)} className="text-zinc-500 hover:text-red-400 transition-colors text-sm">✕</button>
                  </div>
                  <div className="mt-2 space-y-1">
                    {exercise.sets.map((set, idx) => (
                      <div key={idx} className="text-xs text-zinc-400">Set {idx + 1}: {set.weight} kg × {set.reps} reps {set.rpe && `@ RPE ${set.rpe}`}</div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="bg-zinc-800 rounded-xl p-4 border border-zinc-700">
          <h2 className="font-semibold mb-4">Add Exercise</h2>
          
          <div className="relative mb-3">
            <input
              type="text"
              placeholder="Exercise name (e.g., Bench Press)"
              value={exerciseName}
              onChange={(e) => { setExerciseName(e.target.value); setShowExerciseDropdown(true); }}
              onFocus={() => setShowExerciseDropdown(true)}
              className="w-full bg-zinc-700 border border-zinc-600 rounded-lg px-4 py-3 focus:outline-none focus:border-emerald-500"
            />
            
            {showExerciseDropdown && getFilteredExercises().length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-zinc-700 rounded-lg shadow-xl border border-zinc-600 overflow-hidden z-10 max-h-64 overflow-y-auto">
                {getFilteredExercises().map((item, idx) => (
                  <button key={idx} onClick={() => selectExercise(item.name)} className="w-full text-left px-4 py-2 hover:bg-zinc-600 transition-colors text-sm flex justify-between items-center">
                    <span>{item.name}</span>
                    {item.isCommon ? <span className="text-xs text-zinc-500">common</span> : <span className="text-xs text-zinc-400">{savedExercises[item.name.toLowerCase()]?.sets.length} sets</span>}
                  </button>
                ))}
                <button onClick={() => setShowExerciseDropdown(false)} className="w-full text-center px-4 py-2 text-zinc-400 text-xs hover:bg-zinc-600 border-t border-zinc-600">Close</button>
              </div>
            )}
          </div>

          {exerciseName && savedExercises[exerciseName.toLowerCase()] && (
            <div className="bg-zinc-700/50 rounded-lg p-2 mb-3 text-xs text-zinc-400">
              Previous best: <span className="text-amber-400 font-medium">{getExercisePR(exerciseName).maxWeight} kg</span> · Est. 1RM: <span className="text-purple-400 font-medium">{getExercisePR(exerciseName).max1RM} kg</span>
            </div>
          )}

          <div className="space-y-2 mb-3">
            {sets.map((set, index) => (
              <div key={index} className="flex items-center gap-2">
                <span className="text-zinc-500 text-xs w-8">#{index + 1}</span>
                <input type="number" placeholder="kg" value={set.weight} onChange={(e) => updateSet(index, 'weight', e.target.value)} className="w-20 bg-zinc-700 border border-zinc-600 rounded-lg px-2 py-2 text-center text-sm focus:outline-none focus:border-emerald-500" />
                <span className="text-zinc-500 text-xs">kg ×</span>
                <input type="number" placeholder="reps" value={set.reps} onChange={(e) => updateSet(index, 'reps', e.target.value)} className="w-16 bg-zinc-700 border border-zinc-600 rounded-lg px-2 py-2 text-center text-sm focus:outline-none focus:border-emerald-500" />
                <input type="number" placeholder="RPE" value={set.rpe} onChange={(e) => updateSet(index, 'rpe', e.target.value)} className="w-14 bg-zinc-700 border border-zinc-600 rounded-lg px-2 py-2 text-center text-sm focus:outline-none focus:border-emerald-500" min="1" max="10" step="0.5" />
                {sets.length > 1 && <button onClick={() => removeSet(index)} className="text-zinc-500 hover:text-red-400 p-1 transition-colors">✕</button>}
              </div>
            ))}
          </div>

          <input type="text" placeholder="Notes for this exercise (optional)" value={exerciseNotes} onChange={(e) => setExerciseNotes(e.target.value)} className="w-full bg-zinc-700 border border-zinc-600 rounded-lg px-3 py-2 text-sm mb-3 focus:outline-none focus:border-emerald-500" />

          <div className="flex gap-2 mb-3">
            <button onClick={addSet} className="flex-1 border border-zinc-600 hover:border-zinc-500 text-zinc-300 py-2 rounded-lg transition-colors text-sm">+ Add Set</button>
            <button onClick={duplicateLastSet} className="flex-1 border border-zinc-600 hover:border-zinc-500 text-zinc-300 py-2 rounded-lg transition-colors text-sm">⧉ Duplicate</button>
          </div>

          <button onClick={addExercise} className="w-full bg-emerald-600 hover:bg-emerald-500 text-white py-3 rounded-lg font-medium transition-colors active:scale-98">Log Exercise</button>
        </div>

        <div className="mt-4">
          <textarea placeholder="Session notes (how you felt, etc.)" value={sessionNotes} onChange={(e) => setSessionNotes(e.target.value)} className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-emerald-500 resize-none" rows={2} />
        </div>

        {showTemplateModal && (
          <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
            <div className="bg-zinc-800 rounded-xl p-4 w-full max-w-sm border border-zinc-700">
              <h3 className="font-semibold mb-3">Save as Template</h3>
              <input type="text" placeholder="Template name (e.g., Push Day)" value={templateName} onChange={(e) => setTemplateName(e.target.value)} className="w-full bg-zinc-700 border border-zinc-600 rounded-lg px-4 py-2 mb-3 focus:outline-none focus:border-emerald-500" />
              <p className="text-xs text-zinc-400 mb-3">Will save: {activeSession.exercises.map(e => e.name).join(', ') || 'No exercises yet'}</p>
              <div className="flex gap-2">
                <button onClick={() => setShowTemplateModal(false)} className="flex-1 border border-zinc-600 py-2 rounded-lg text-sm">Cancel</button>
                <button onClick={saveAsTemplate} className="flex-1 bg-emerald-600 hover:bg-emerald-500 py-2 rounded-lg text-sm font-medium">Save</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
