import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ExternalLink,
  Heart,
  Mail,
  MessageCircle,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { STORE_LINKS } from '../data/catalog';
import {
  ENTREPRENEUR_BOTPRESS_MESSAGE,
  openBotpressChat,
} from '../utils/botpress';

interface BienestometroModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface QuestionOption {
  letter: 'A' | 'B' | 'C' | 'D';
  label: string;
  points: 1 | 2 | 3 | 4;
}

interface QuestionItem {
  id: number;
  prompt: string;
  options: QuestionOption[];
}

const QUESTIONS: QuestionItem[] = [
  {
    id: 1,
    prompt: '¿Cómo te has sentido contigo misma últimamente?',
    options: [
      { letter: 'A', label: 'Funcionando pero muy cansada por dentro', points: 1 },
      { letter: 'B', label: 'En automático la mayor parte del tiempo', points: 2 },
      { letter: 'C', label: 'A veces me reconecto, pero me cuesta sostenerlo', points: 3 },
      { letter: 'D', label: 'Me siento más presente y en calma', points: 4 },
    ],
  },
  {
    id: 2,
    prompt: '¿Cómo describirías tu energía en el día a día?',
    options: [
      { letter: 'A', label: 'Muy baja, me cuesta lo básico', points: 1 },
      { letter: 'B', label: 'Sigo el ritmo pero sin motivación', points: 2 },
      { letter: 'C', label: 'Cambiante, días buenos y malos', points: 3 },
      { letter: 'D', label: 'Más estable, mejora poco a poco', points: 4 },
    ],
  },
  {
    id: 3,
    prompt: '¿Qué se siente más verdadero en tu vida hoy?',
    options: [
      { letter: 'A', label: 'Estoy sobreviviendo emocionalmente', points: 1 },
      { letter: 'B', label: 'Cumplo pero estoy desconectada', points: 2 },
      { letter: 'C', label: 'Estoy en transición', points: 3 },
      { letter: 'D', label: 'Reorganizo mi vida desde dentro', points: 4 },
    ],
  },
  {
    id: 4,
    prompt: '¿Cómo está tu relación contigo misma?',
    options: [
      { letter: 'A', label: 'Me dejo siempre para el final', points: 1 },
      { letter: 'B', label: 'Me cuesta priorizarme', points: 2 },
      { letter: 'C', label: 'Empiezo a prestarme atención', points: 3 },
      { letter: 'D', label: 'Aprendo a elegirme con conciencia', points: 4 },
    ],
  },
  {
    id: 5,
    prompt: '¿Qué tan presente te sientes contigo hoy?',
    options: [
      { letter: 'A', label: 'Casi nada, voy en automático', points: 1 },
      { letter: 'B', label: 'Poco, solo en momentos', points: 2 },
      { letter: 'C', label: 'A ratos vuelvo a mí', points: 3 },
      { letter: 'D', label: 'Cada vez más presente', points: 4 },
    ],
  },
];

const LOCAL_STORAGE_EMAILS_KEY = 'kichi_bienestometro_emails';

type ModalPhase =
  | 'welcome'
  | 'questions'
  | 'capture'
  | 'confirmed'
  | 'already_submitted';

function computeInternalArchetype(totalPoints: number): string {
  if (totalPoints <= 8) return 'LA AGOTADA';
  if (totalPoints <= 11) return 'LA DESCONECTADA';
  if (totalPoints <= 14) return 'EN PAUSA';
  if (totalPoints <= 18) return 'EN RECONSTRUCCIÓN';
  return 'FLORECIENDO';
}

function readStoredEmails(): string[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_EMAILS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === 'string')
      : [];
  } catch {
    return [];
  }
}

function persistSubmittedEmail(email: string): void {
  try {
    const normalized = email.trim().toLowerCase();
    const existing = readStoredEmails();
    if (!existing.includes(normalized)) {
      window.localStorage.setItem(
        LOCAL_STORAGE_EMAILS_KEY,
        JSON.stringify([...existing, normalized])
      );
    }
  } catch {
    // Ignorar si localStorage no está disponible
  }
}

function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export const BienestometroModal: React.FC<BienestometroModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [phase, setPhase] = useState<ModalPhase>('welcome');
  const [questionIndex, setQuestionIndex] = useState<number>(0);
  const [answers, setAnswers] = useState<Record<number, QuestionOption>>({});
  const [nombre, setNombre] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen) {
      setPhase('welcome');
      setQuestionIndex(0);
      setAnswers({});
      setNombre('');
      setEmail('');
      setFormError(null);
      setIsSubmitting(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const totalSteps = QUESTIONS.length + 2; // Bienvenida + 5 preguntas + Captura email
  const currentStepNumber =
    phase === 'welcome'
      ? 1
      : phase === 'questions'
        ? questionIndex + 2
        : totalSteps;
  const progressPercent =
    phase === 'confirmed' || phase === 'already_submitted'
      ? 100
      : Math.round((currentStepNumber / totalSteps) * 100);

  const currentQuestion = QUESTIONS[questionIndex];
  const selectedOption = currentQuestion ? answers[currentQuestion.id] : undefined;

  const handleSelectOption = (option: QuestionOption) => {
    if (!currentQuestion) return;
    setAnswers((prev) => ({
      ...prev,
      [currentQuestion.id]: option,
    }));
  };

  const handleNextQuestion = () => {
    if (!selectedOption) return;
    if (questionIndex < QUESTIONS.length - 1) {
      setQuestionIndex((prev) => prev + 1);
    } else {
      setPhase('capture');
    }
  };

  const handlePrevious = () => {
    if (phase === 'capture') {
      setPhase('questions');
      setQuestionIndex(QUESTIONS.length - 1);
      return;
    }
    if (phase === 'questions') {
      if (questionIndex > 0) {
        setQuestionIndex((prev) => prev - 1);
      } else {
        setPhase('welcome');
      }
    }
  };

  const handleSubmitCapture = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const trimmedName = nombre.trim();
    const normalizedEmail = email.trim().toLowerCase();

    if (trimmedName.length < 2) {
      setFormError('Por favor ingresa tu nombre y apellido.');
      return;
    }

    if (!isValidEmail(normalizedEmail)) {
      setFormError('Por favor ingresa un correo electrónico válido.');
      return;
    }

    setIsSubmitting(true);

    try {
      // 1. Verificar únicamente si el email ya está guardado en localStorage
      const localEmails = readStoredEmails();
      if (localEmails.includes(normalizedEmail)) {
        setPhase('already_submitted');
        setIsSubmitting(false);
        return;
      }

      // 2. Calcular puntaje y arquetipo internamente (NUNCA se muestran en pantalla)
      const totalScore = QUESTIONS.reduce(
        (sum, q) => sum + (answers[q.id]?.points ?? 1),
        0
      );
      const archetype = computeInternalArchetype(totalScore);

      // 3. Enviar a Google Apps Script con mode: 'no-cors' y Content-Type text/plain;charset=utf-8
      const response = await fetch(STORE_LINKS.bienestometroAppsScriptUrl, {
        method: 'POST',
        mode: 'no-cors',
        headers: {
          'Content-Type': 'text/plain;charset=utf-8',
        },
        body: JSON.stringify({
          nombre: trimmedName,
          email: normalizedEmail,
          puntaje: totalScore,
          arquetipo: archetype,
        }),
      });

      if (response.type !== 'opaque') {
        const rawText = await response.text();
        if (rawText) {
          try {
            const parsedResponse = JSON.parse(rawText) as { status?: string };
            if (parsedResponse.status === 'already_sent') {
              persistSubmittedEmail(normalizedEmail);
              setPhase('already_submitted');
              return;
            }
          } catch {
            // Ignorar si la respuesta no es JSON
          }
        }
      }

      // 4. Guardar email en localStorage y mostrar confirmación de inmediato
      persistSubmittedEmail(normalizedEmail);
      setPhase('confirmed');
    } catch {
      setFormError(
        'Ocurrió un inconveniente de conexión al enviar tu test. Intenta nuevamente.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetLocalTest = () => {
    try {
      window.localStorage.removeItem(LOCAL_STORAGE_EMAILS_KEY);
    } catch {
      // Ignorar si localStorage no está disponible
    }
    setPhase('welcome');
    setQuestionIndex(0);
    setAnswers({});
    setNombre('');
    setEmail('');
    setFormError(null);
    setIsSubmitting(false);
  };

  const handleOpenBotpressFromModal = () => {
    onClose();
    window.setTimeout(() => {
      openBotpressChat(ENTREPRENEUR_BOTPRESS_MESSAGE);
    }, 150);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#3B2A28]/45 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bienestometro-modal-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-xl rounded-2xl overflow-hidden shadow-[0_28px_65px_-22px_rgba(79,48,44,0.45)] border-[1.5px] border-transparent"
        style={{
          background:
            'linear-gradient(165deg, #FFFDFB 0%, #FDF3EE 52%, #FCEAE0 100%) padding-box, linear-gradient(135deg, #DFBC84 0%, #C99A6B 38%, #D8948D 70%, #EBD09E 100%) border-box',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Barra superior de progreso */}
        <div className="relative h-1.5 w-full bg-[#EFE0D5]">
          <div
            className="h-full transition-all duration-300 ease-out"
            style={{
              width: `${progressPercent}%`,
              background:
                'linear-gradient(90deg, #C9A15D 0%, #C97F78 60%, #B56560 100%)',
            }}
          />
        </div>

        {/* Botón cerrar */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar Bienestómetro"
          className="absolute top-4 right-4 z-10 w-9 h-9 rounded-full bg-[#FFFDFB]/90 border border-[#DFC6B2] flex items-center justify-center text-[#57413D] hover:text-[#3B2A28] hover:border-[#C99A6B] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8F4E48]"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>

        <div className="relative p-6 sm:p-9">
          {/* ================= PASO 1: BIENVENIDA ================= */}
          {phase === 'welcome' && (
            <div className="text-center py-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-sm bg-[#FFFDFB]/85 border border-[#E5C99E] text-[11px] font-semibold tracking-[0.14em] uppercase text-[#8F6827] mb-5">
                <Sparkles className="w-3.5 h-3.5 text-[#C9A15D]" aria-hidden="true" />
                <span>Bienestómetro Kichi</span>
              </div>

              <h2
                id="bienestometro-modal-title"
                className="font-serif text-2xl sm:text-3xl font-semibold text-[#3B2A28] leading-snug mb-4 [text-wrap:balance]"
              >
                Un minuto para volver a ti con honestidad y cariño
              </h2>

              <p className="text-sm sm:text-base text-[#57413D] leading-relaxed max-w-md mx-auto mb-6">
                Responde estas 5 preguntas breves desde lo que sientes hoy. No hay respuestas
                buenas ni malas; al finalizar recibirás tu resultado personalizado y un regalo
                exclusivo directamente en tu correo electrónico.
              </p>

              <div className="kintsugi-divider max-w-xs mx-auto mb-6" aria-hidden="true" />

              <button
                type="button"
                onClick={() => {
                  setPhase('questions');
                  setQuestionIndex(0);
                }}
                className="btn-rose-gold inline-flex items-center justify-center gap-2.5 px-8 py-3.5 rounded-lg text-sm sm:text-base font-semibold text-white cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8F4E48]"
              >
                <span>Comenzar</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          )}

          {/* ================= PASO 2: 5 PREGUNTAS ================= */}
          {phase === 'questions' && currentQuestion && (
            <div>
              <div className="flex items-center justify-between pr-10 mb-5">
                <span className="text-xs font-semibold tracking-[0.12em] uppercase text-[#9D5D56]">
                  Pregunta {questionIndex + 1} de {QUESTIONS.length}
                </span>
                <span className="text-xs text-[#8E736D]">Escúchate sin prisa</span>
              </div>

              <h2
                id="bienestometro-modal-title"
                className="font-serif text-xl sm:text-2xl font-semibold text-[#3B2A28] leading-snug mb-6 [text-wrap:balance]"
              >
                {currentQuestion.prompt}
              </h2>

              <div className="space-y-3 mb-7" role="radiogroup" aria-label={currentQuestion.prompt}>
                {currentQuestion.options.map((option) => {
                  const isSelected = selectedOption?.letter === option.letter;
                  return (
                    <button
                      key={option.letter}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      onClick={() => handleSelectOption(option)}
                      className={`w-full text-left px-4 py-3.5 rounded-xl border transition-all flex items-center gap-3.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8F4E48] ${
                        isSelected
                          ? 'bg-[#FFFDFB] border-[#B86F68] shadow-[0_8px_20px_-10px_rgba(181,101,96,0.42)] ring-1 ring-[#C9A15D]/50'
                          : 'bg-[#FFFDFB]/80 border-[#E7C9BA] hover:border-[#C99A6B] hover:bg-[#FFFDFB]'
                      }`}
                    >
                      <span
                        className={`w-7 h-7 rounded-full border text-xs font-semibold flex items-center justify-center shrink-0 transition-colors ${
                          isSelected
                            ? 'bg-[#B56560] border-[#B56560] text-white'
                            : 'bg-[#FDF5F2] border-[#DFC6B2] text-[#7D4B46]'
                        }`}
                      >
                        {isSelected ? (
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : (
                          option.letter
                        )}
                      </span>
                      <span className="text-sm sm:text-[15px] text-[#3B2A28] leading-snug">
                        {option.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#EAD9CA]/80">
                <button
                  type="button"
                  onClick={handlePrevious}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-sm font-medium text-[#6E5854] hover:text-[#3B2A28] hover:bg-[#FFFDFB]/70 transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                  <span>Anterior</span>
                </button>

                <button
                  type="button"
                  disabled={!selectedOption}
                  onClick={handleNextQuestion}
                  className="btn-rose-gold inline-flex items-center gap-2 px-6 py-2.5 rounded-lg text-sm font-semibold text-white cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed disabled:transform-none whitespace-nowrap"
                >
                  <span>
                    {questionIndex < QUESTIONS.length - 1 ? 'Siguiente' : 'Continuar'}
                  </span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}

          {/* ================= PASO 3: CAPTURA DE NOMBRE Y EMAIL ================= */}
          {phase === 'capture' && (
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-sm bg-[#FFFDFB]/85 border border-[#E5C99E] text-[11px] font-semibold tracking-[0.14em] uppercase text-[#8F6827] mb-4">
                <Mail className="w-3.5 h-3.5 text-[#C9A15D]" aria-hidden="true" />
                <span>Último paso</span>
              </div>

              <h2
                id="bienestometro-modal-title"
                className="font-serif text-xl sm:text-2xl font-semibold text-[#3B2A28] leading-snug mb-3"
              >
                Tu Bienestómetro está listo
              </h2>

              <p className="text-sm sm:text-base text-[#57413D] leading-relaxed mb-6">
                Tu Bienestómetro está listo. Ingresa tu nombre y tu correo electrónico para
                enviarte tu resultado personalizado junto con un regalo pensado con cariño para ti.
              </p>

              <form onSubmit={handleSubmitCapture} className="space-y-4" noValidate>
                <div>
                  <label
                    htmlFor="bienestometro-nombre"
                    className="block text-xs font-semibold uppercase tracking-[0.08em] text-[#6E5854] mb-1.5"
                  >
                    Nombre y apellido *
                  </label>
                  <div className="relative">
                    <User
                      className="w-4 h-4 text-[#9D7872] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      id="bienestometro-nombre"
                      type="text"
                      required
                      autoComplete="name"
                      value={nombre}
                      onChange={(e) => setNombre(e.target.value)}
                      placeholder="Ej: Camila Rojas"
                      className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#FFFDFB] border border-[#DFC6B2] text-sm text-[#3B2A28] placeholder:text-[#9E8680] focus:outline-none focus:border-[#B86F68] focus:ring-2 focus:ring-[#EBC7BE]/60"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="bienestometro-email"
                    className="block text-xs font-semibold uppercase tracking-[0.08em] text-[#6E5854] mb-1.5"
                  >
                    Email *
                  </label>
                  <div className="relative">
                    <Mail
                      className="w-4 h-4 text-[#9D7872] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      id="bienestometro-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="tu.correo@ejemplo.com"
                      className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#FFFDFB] border border-[#DFC6B2] text-sm text-[#3B2A28] placeholder:text-[#9E8680] focus:outline-none focus:border-[#B86F68] focus:ring-2 focus:ring-[#EBC7BE]/60"
                    />
                  </div>
                </div>

                {formError && (
                  <p
                    role="alert"
                    className="text-xs sm:text-sm text-[#8F3E3B] bg-[#FAE4E2] border border-[#EAC4C0] rounded-lg px-3.5 py-2.5"
                  >
                    {formError}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <button
                    type="button"
                    onClick={handlePrevious}
                    disabled={isSubmitting}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-sm font-medium text-[#6E5854] hover:text-[#3B2A28] transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                    <span>Revisar respuestas</span>
                  </button>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="btn-rose-gold inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg text-sm font-semibold text-white cursor-pointer disabled:opacity-60 disabled:cursor-wait whitespace-nowrap"
                  >
                    <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>
                      {isSubmitting ? 'Enviando...' : 'Recibir mi resultado y regalo'}
                    </span>
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* ================= PASO 4A: CONFIRMACIÓN (SIN REVELAR ARQUETIPO) ================= */}
          {phase === 'confirmed' && (
            <div className="text-center py-2">
              <div className="w-12 h-12 rounded-full bg-[#FBF2D8] border border-[#DFC68B] flex items-center justify-center mx-auto mb-5">
                <Heart className="w-6 h-6 text-[#B56560]" aria-hidden="true" />
              </div>

              <h2
                id="bienestometro-modal-title"
                className="font-serif text-2xl font-semibold text-[#3B2A28] mb-3"
              >
                Tu regalo está en camino
              </h2>

              <p className="text-sm sm:text-base text-[#57413D] leading-relaxed max-w-md mx-auto mb-6">
                ¡Listo! Hemos enviado tu resultado personalizado y tu regalo de Kichi a tu
                correo electrónico. Revisa tu bandeja de entrada (y por si acaso tu carpeta de
                spam o promociones).
              </p>

              <div className="kintsugi-divider max-w-xs mx-auto mb-6" aria-hidden="true" />

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
                <a
                  href={STORE_LINKS.oriflameStore}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-rose-gold-outline inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg text-xs sm:text-sm font-semibold text-[#6E3E3A]"
                >
                  <span>Explorar Cuidado Personal (20% dcto + envío gratis)</span>
                  <ExternalLink className="w-4 h-4 shrink-0 text-[#B86F68]" aria-hidden="true" />
                </a>

                <button
                  type="button"
                  onClick={handleOpenBotpressFromModal}
                  className="btn-rose-gold-outline inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg text-xs sm:text-sm font-semibold text-[#6E3E3A] cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4 shrink-0 text-[#B86F68]" aria-hidden="true" />
                  <span>Conversar sobre emprender desde casa</span>
                </button>
              </div>
            </div>
          )}

          {/* ================= PASO 4B: CORREO YA UTILIZADO ================= */}
          {phase === 'already_submitted' && (
            <div className="text-center py-2">
              <div className="rounded-2xl border border-[#DFC68B] bg-gradient-to-br from-[#FFFDFB] via-[#FDF2EE] to-[#FBE8E2] px-5 py-6 sm:px-7 sm:py-7 shadow-[0_12px_30px_-18px_rgba(181,101,96,0.35)] mb-6">
                <div className="w-12 h-12 rounded-full bg-[#FBF2D8] border border-[#DFC68B] flex items-center justify-center mx-auto mb-4">
                  <Mail className="w-6 h-6 text-[#8F6827]" aria-hidden="true" />
                </div>

                <h2
                  id="bienestometro-modal-title"
                  className="font-serif text-xl sm:text-2xl font-semibold text-[#3B2A28] leading-snug mb-3 [text-wrap:balance]"
                >
                  🌸 Ya enviamos tu diagnóstico y tu regalo imprimible a este correo
                </h2>

                <p className="text-sm sm:text-base text-[#57413D] leading-relaxed max-w-md mx-auto">
                  Para cuidar la magia de este espacio, realizamos un diagnóstico por correo.
                  Revisa tu bandeja de entrada (o la carpeta de promociones/spam), donde ya te
                  espera tu resultado con mucho cariño.
                </p>
              </div>

              <div className="kintsugi-divider max-w-xs mx-auto mb-6" aria-hidden="true" />

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
                <a
                  href={STORE_LINKS.oriflameStore}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-rose-gold-outline inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg text-xs sm:text-sm font-semibold text-[#6E3E3A]"
                >
                  <span>Explorar Cuidado Personal (20% dcto + envío gratis)</span>
                  <ExternalLink className="w-4 h-4 shrink-0 text-[#B86F68]" aria-hidden="true" />
                </a>

                <button
                  type="button"
                  onClick={handleOpenBotpressFromModal}
                  className="btn-rose-gold-outline inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg text-xs sm:text-sm font-semibold text-[#6E3E3A] cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4 shrink-0 text-[#B86F68]" aria-hidden="true" />
                  <span>Conversar sobre emprender desde casa</span>
                </button>
              </div>
            </div>
          )}
          {/* Botón discreto temporal para reiniciar prueba local */}
          <div className="mt-6 pt-3 border-t border-[#EAD9CA]/60 text-center">
            <button
              type="button"
              onClick={handleResetLocalTest}
              className="text-[11px] text-[#9E8680] hover:text-[#6E5854] underline underline-offset-2 transition-colors cursor-pointer"
            >
              Reiniciar prueba local
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
