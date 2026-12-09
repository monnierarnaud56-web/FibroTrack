'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { Activity, Clock, MapPin, Plus, Trash2, Calendar, AlertCircle } from 'lucide-react';

interface FibroLog {
  id: string;
  pain_level: number;
  body_zone: string;
  symptom_type: string | null;
  notes: string | null;
  logged_at: string;
}

const BODY_ZONES = [
  'Généralisé',
  'Nuque / Cou',
  'Épaules',
  'Haut du dos',
  'Bas du dos',
  'Jambes',
  'Mains / Bras',
  'Tête',
];

const SYMPTOM_TYPES = [
  'Brûlure',
  'Raideur',
  'Élancement',
  'Fatigue extrême',
  'Brouillard (Fog)',
  'Fourmillements',
];

export default function FibroTracker() {
  const [logs, setLogs] = useState<FibroLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // États du formulaire rapide
  const [painLevel, setPainLevel] = useState<number>(5);
  const [bodyZone, setBodyZone] = useState<string>('Généralisé');
  const [symptomType, setSymptomType] = useState<string>('Raideur');
  const [notes, setNotes] = useState<string>('');
  const [customTime, setCustomTime] = useState<string>('');

  useEffect(() => {
    fetchLogs();
    // Initialiser l'heure locale par défaut au format YYYY-MM-DDTHH:mm
    setDefaultLocalTime();
  }, []);

  const setDefaultLocalTime = () => {
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    setCustomTime(now.toISOString().slice(0, 16));
  };

  const fetchLogs = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('FibroLogs')
      .select('*')
      .order('logged_at', { ascending: false })
      .limit(50);

    if (!error && data) {
      setLogs(data);
    }
    setLoading(false);
  };

  const handleSaveLog = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    const logDate = customTime ? new Date(customTime).toISOString() : new Date().toISOString();

    const { data, error } = await supabase
      .from('FibroLogs')
      .insert([
        {
          pain_level: painLevel,
          body_zone: bodyZone,
          symptom_type: symptomType,
          notes: notes.trim() || null,
          logged_at: logDate,
        },
      ])
      .select();

    if (!error && data) {
      setLogs([data[0], ...logs].sort((a, b) => new Date(b.logged_at).getTime() - new Date(a.logged_at).getTime()));
      setNotes('');
      setDefaultLocalTime();
    }
    setSaving(false);
  };

  const handleDeleteLog = async (id: string) => {
    await supabase.from('FibroLogs').delete().eq('id', id);
    setLogs(logs.filter((l) => l.id !== id));
  };

  // Couleur dynamique selon l'intensité (1 à 10)
  const getPainColor = (level: number) => {
    if (level <= 3) return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40';
    if (level <= 6) return 'bg-amber-500/20 text-amber-400 border-amber-500/40';
    if (level <= 8) return 'bg-orange-500/20 text-orange-400 border-orange-500/40';
    return 'bg-rose-500/20 text-rose-400 border-rose-500/40';
  };

  const getPainBadgeSolid = (level: number) => {
    if (level <= 3) return 'bg-emerald-500 text-slate-950';
    if (level <= 6) return 'bg-amber-500 text-slate-950';
    if (level <= 8) return 'bg-orange-500 text-white';
    return 'bg-rose-600 text-white';
  };

  // Formatage date & heure lisible
  const formatDateTime = (isoString: string) => {
    const date = new Date(isoString);
    const today = new Date();
    const isToday =
      date.getDate() === today.getDate() &&
      date.getMonth() === today.getMonth() &&
      date.getFullYear() === today.getFullYear();

    const timeStr = date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
    if (isToday) return `Aujourd'hui à ${timeStr}`;

    const dateStr = date.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' });
    return `${dateStr} à ${timeStr}`;
  };

  return (
    <div className="max-w-lg mx-auto min-h-screen flex flex-col pb-12 px-4 pt-6">
      {/* EN-TÊTE MOBILE */}
      <header className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-rose-600 to-amber-500 flex items-center justify-center text-white shadow-lg shadow-rose-500/20">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-black text-xl tracking-tight text-white">FibroLogs</h1>
            <p className="text-xs text-slate-400">Suivi instantané des douleurs</p>
          </div>
        </div>
      </header>

      {/* CARTE DE SAISIE RAPIDE */}
      <form onSubmit={handleSaveLog} className="bg-slate-900/90 border border-slate-800 rounded-3xl p-5 shadow-xl space-y-5 mb-8">
        {/* 1. INTENSITÉ 1 À 10 */}
        <div>
          <div className="flex justify-between items-center mb-2.5">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 text-rose-400" /> Intensité
            </label>
            <span className={`px-2.5 py-0.5 rounded-full text-xs font-black ${getPainBadgeSolid(painLevel)}`}>
              {painLevel} / 10
            </span>
          </div>
          <div className="grid grid-cols-5 gap-2">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => setPainLevel(num)}
                className={`py-2.5 rounded-xl font-black text-sm border transition-all ${
                  painLevel === num
                    ? `${getPainBadgeSolid(num)} scale-105 shadow-md border-transparent`
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                }`}
              >
                {num}
              </button>
            ))}
          </div>
        </div>

        {/* 2. ZONE DU CORPS */}
        <div>
          <label className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5 mb-2">
            <MapPin className="w-3.5 h-3.5 text-amber-400" /> Zone principale
          </label>
          <div className="flex flex-wrap gap-1.5">
            {BODY_ZONES.map((zone) => (
              <button
                key={zone}
                type="button"
                onClick={() => setBodyZone(zone)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                  bodyZone === zone
                    ? 'bg-indigo-600 border-indigo-500 text-white'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                {zone}
              </button>
            ))}
          </div>
        </div>

        {/* 3. TYPE DE RESSENTI */}
        <div>
          <label className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2 block">
            Ressenti / Symptôme
          </label>
          <div className="flex flex-wrap gap-1.5">
            {SYMPTOM_TYPES.map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setSymptomType(type)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                  symptomType === type
                    ? 'bg-rose-500/20 border-rose-500 text-rose-300'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                {type}
              </button>
            ))}
          </div>
        </div>

        {/* 4. HEURE & NOTE OPTIONNELLE */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <div>
            <label className="text-[11px] text-slate-400 flex items-center gap-1 mb-1">
              <Clock className="w-3 h-3" /> Date & Heure
            </label>
            <input
              type="datetime-local"
              value={customTime}
              onChange={(e) => setCustomTime(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="text-[11px] text-slate-400 mb-1 block">Note rapide (optionnel)</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ex: Réveil, pluie, fatigue..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        {/* BOUTON DE VALIDATION */}
        <button
          type="submit"
          disabled={saving}
          className="w-full bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-500 hover:to-amber-500 text-white font-black py-3.5 rounded-2xl shadow-lg shadow-rose-500/20 transition transform active:scale-95 flex items-center justify-center gap-2 text-sm"
        >
          <Plus className="w-5 h-5" />
          {saving ? 'Enregistrement...' : 'Enregistrer maintenant'}
        </button>
      </form>

      {/* HISTORIQUE CHRONOLOGIQUE */}
      <section className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5" /> Journal récent ({logs.length})
          </h2>
        </div>

        {loading ? (
          <p className="text-center text-xs text-slate-500 py-8">Chargement du journal...</p>
        ) : logs.length === 0 ? (
          <div className="bg-slate-900/50 border border-dashed border-slate-800 rounded-2xl p-8 text-center text-xs text-slate-500">
            Aucune douleur enregistrée pour le moment.
          </div>
        ) : (
          <div className="space-y-2.5">
            {logs.map((log) => (
              <div
                key={log.id}
                className="bg-slate-900 border border-slate-800/90 rounded-2xl p-3.5 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3.5">
                  <div
                    className={`w-11 h-11 rounded-2xl border flex flex-col items-center justify-center font-black shrink-0 ${getPainColor(
                      log.pain_level
                    )}`}
                  >
                    <span className="text-base leading-none">{log.pain_level}</span>
                    <span className="text-[9px] opacity-75">/10</span>
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-sm text-white">{log.body_zone}</span>
                      {log.symptom_type && (
                        <span className="text-[10px] px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 font-medium">
                          {log.symptom_type}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5">{formatDateTime(log.logged_at)}</p>
                    {log.notes && <p className="text-xs text-slate-300 mt-1 italic">« {log.notes} »</p>}
                  </div>
                </div>

                <button
                  onClick={() => handleDeleteLog(log.id)}
                  className="text-slate-600 hover:text-rose-400 p-2 transition"
                  aria-label="Supprimer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
