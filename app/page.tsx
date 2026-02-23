'use client'

import React, { useState, useRef, useEffect, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Badge } from '@/components/ui/badge'
import {
  FiSend,
  FiUser,
  FiCheckCircle,
  FiCircle,
  FiClipboard,
  FiShield,
  FiHeart,
  FiMonitor,
  FiUsers,
  FiCalendar,
  FiArrowRight,
  FiMessageCircle,
  FiLoader,
  FiChevronRight,
  FiMenu,
  FiX,
  FiCpu,
  FiStar,
  FiFileText,
} from 'react-icons/fi'
import { HiOutlineOfficeBuilding } from 'react-icons/hi'

// ─── Constants ────────────────────────────────────────────────────────────────

const AGENT_ID = '699c134a7f7b28da0b8f83b5'
const AGENT_NAME = 'HR Onboarding Assistant'

interface ChecklistItem {
  task: string
  completed: boolean
}

interface ChatMessage {
  id: string
  role: 'user' | 'agent' | 'error'
  text: string
  timestamp: string
  onboarding_stage?: string
  checklist_items?: ChecklistItem[]
  next_steps?: string[]
  progress_percentage?: number
  files?: { file_url: string; name?: string }[]
}

const STAGES = [
  { key: 'welcome', label: 'Welcome', icon: FiUser },
  { key: 'paperwork', label: 'Paperwork', icon: FiClipboard },
  { key: 'benefits', label: 'Benefits', icon: FiHeart },
  { key: 'policies', label: 'Company Policies', icon: FiShield },
  { key: 'it_setup', label: 'IT & Security', icon: FiMonitor },
  { key: 'meetings', label: 'Meetings', icon: FiUsers },
  { key: 'complete', label: 'Complete', icon: FiCheckCircle },
] as const

const QUICK_CARDS = [
  { text: 'Help me with tax forms', icon: FiClipboard },
  { text: 'Explain benefits options', icon: FiHeart },
  { text: 'Company policies overview', icon: FiShield },
  { text: 'IT setup assistance', icon: FiMonitor },
  { text: 'Schedule team meetings', icon: FiCalendar },
  { text: 'Start my onboarding journey', icon: FiArrowRight },
]

const SAMPLE_MESSAGES: ChatMessage[] = [
  {
    id: 'sample-1',
    role: 'user',
    text: 'Start my onboarding journey',
    timestamp: '9:00 AM',
  },
  {
    id: 'sample-2',
    role: 'agent',
    text: "Welcome aboard! We're thrilled to have you join the team. I'm your HR Onboarding Assistant, and I'll guide you through every step of the process.\n\nHere's what we'll cover together:\n\n### Your Onboarding Journey\n\n1. **Paperwork & Documentation** - Tax forms, banking details, and employment agreements\n2. **Benefits Enrollment** - Health insurance, 401(k), and other perks\n3. **Company Policies** - Code of conduct, remote work policy, and time off\n4. **IT & Security Setup** - Laptop, email, VPN, and security training\n5. **Team Introductions** - Meet your manager, team members, and key stakeholders\n\nLet's start with your paperwork. Do you have your government-issued ID and Social Security card ready?",
    timestamp: '9:01 AM',
    onboarding_stage: 'welcome',
    checklist_items: [
      { task: 'Review welcome packet', completed: true },
      { task: 'Complete W-4 tax form', completed: false },
      { task: 'Set up direct deposit', completed: false },
      { task: 'Sign employment agreement', completed: false },
      { task: 'Enroll in benefits', completed: false },
    ],
    next_steps: [
      'Fill out W-4 tax form',
      'Provide banking details for direct deposit',
      'Review the employee handbook',
    ],
    progress_percentage: 15,
  },
  {
    id: 'sample-3',
    role: 'user',
    text: 'Yes, I have my documents ready. Let me fill out the W-4 form.',
    timestamp: '9:05 AM',
  },
  {
    id: 'sample-4',
    role: 'agent',
    text: "Great! Let's get your **W-4 tax form** filled out.\n\nI'll need the following information:\n\n- **Full legal name** as it appears on your Social Security card\n- **Social Security Number**\n- **Filing status** (Single, Married filing jointly, Head of household)\n- **Number of dependents** if any\n- **Additional withholding** preferences\n\nYou can also access the digital W-4 form through our employee portal. Would you like me to send you the direct link?",
    timestamp: '9:05 AM',
    onboarding_stage: 'paperwork',
    checklist_items: [
      { task: 'Review welcome packet', completed: true },
      { task: 'Complete W-4 tax form', completed: false },
      { task: 'Set up direct deposit', completed: false },
      { task: 'Sign employment agreement', completed: false },
      { task: 'Enroll in benefits', completed: false },
    ],
    next_steps: [
      'Access digital W-4 form',
      'Set up direct deposit next',
      'Ask about filing status options',
    ],
    progress_percentage: 25,
  },
]

// ─── Markdown Renderer ───────────────────────────────────────────────────────

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold">
        {part}
      </strong>
    ) : (
      part
    )
  )
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-1.5">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return (
            <h4 key={i} className="font-semibold text-sm mt-3 mb-1 text-slate-100">
              {line.slice(4)}
            </h4>
          )
        if (line.startsWith('## '))
          return (
            <h3 key={i} className="font-semibold text-base mt-3 mb-1 text-slate-100">
              {line.slice(3)}
            </h3>
          )
        if (line.startsWith('# '))
          return (
            <h2 key={i} className="font-bold text-lg mt-4 mb-2 text-white">
              {line.slice(2)}
            </h2>
          )
        if (line.startsWith('- ') || line.startsWith('* '))
          return (
            <li key={i} className="ml-4 list-disc text-sm text-slate-200">
              {formatInline(line.slice(2))}
            </li>
          )
        if (/^\d+\.\s/.test(line))
          return (
            <li key={i} className="ml-4 list-decimal text-sm text-slate-200">
              {formatInline(line.replace(/^\d+\.\s/, ''))}
            </li>
          )
        if (!line.trim()) return <div key={i} className="h-1" />
        return (
          <p key={i} className="text-sm text-slate-200 leading-relaxed">
            {formatInline(line)}
          </p>
        )
      })}
    </div>
  )
}

// ─── Progress Ring ────────────────────────────────────────────────────────────

function ProgressRing({ percentage }: { percentage: number }) {
  const radius = 52
  const stroke = 6
  const normalizedRadius = radius - stroke
  const circumference = normalizedRadius * 2 * Math.PI
  const safePercentage = typeof percentage === 'number' ? Math.min(100, Math.max(0, percentage)) : 0
  const strokeDashoffset = circumference - (safePercentage / 100) * circumference

  return (
    <div className="relative flex items-center justify-center">
      <svg height={radius * 2} width={radius * 2} className="-rotate-90">
        <circle
          stroke="rgba(51, 65, 85, 0.5)"
          fill="transparent"
          strokeWidth={stroke}
          r={normalizedRadius}
          cx={radius}
          cy={radius}
        />
        <circle
          stroke="url(#progressGradient)"
          fill="transparent"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={strokeDashoffset}
          r={normalizedRadius}
          cx={radius}
          cy={radius}
          className="transition-all duration-700 ease-out"
        />
        <defs>
          <linearGradient id="progressGradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#3b82f6" />
            <stop offset="100%" stopColor="#22c55e" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute flex flex-col items-center">
        <span className="text-2xl font-bold text-white">{safePercentage}%</span>
        <span className="text-[10px] text-slate-400 uppercase tracking-wider">Complete</span>
      </div>
    </div>
  )
}

// ─── Stage Stepper ────────────────────────────────────────────────────────────

function StageStepper({ currentStage }: { currentStage: string }) {
  const currentIndex = STAGES.findIndex((s) => s.key === currentStage)

  return (
    <div className="space-y-1">
      {STAGES.map((stage, index) => {
        const Icon = stage.icon
        const isActive = stage.key === currentStage
        const isCompleted = currentIndex > index
        const isFuture = currentIndex < index

        return (
          <div key={stage.key} className="flex items-center gap-3 group">
            <div className="flex flex-col items-center">
              <div
                className={`w-9 h-9 rounded-full flex items-center justify-center border-2 transition-all duration-300 ${
                  isCompleted
                    ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400'
                    : isActive
                    ? 'bg-blue-500/20 border-blue-500 text-blue-400 shadow-lg shadow-blue-500/20'
                    : 'border-slate-600 text-slate-500 bg-slate-800/50'
                }`}
              >
                {isCompleted ? (
                  <FiCheckCircle className="w-4 h-4" />
                ) : (
                  <Icon className="w-4 h-4" />
                )}
              </div>
              {index < STAGES.length - 1 && (
                <div
                  className={`w-0.5 h-4 my-0.5 rounded-full transition-all duration-300 ${
                    isCompleted ? 'bg-emerald-500/60' : 'bg-slate-700'
                  }`}
                />
              )}
            </div>
            <div className={`flex-1 pb-4 ${index === STAGES.length - 1 ? 'pb-0' : ''}`}>
              <span
                className={`text-sm font-medium transition-colors ${
                  isActive
                    ? 'text-blue-400'
                    : isCompleted
                    ? 'text-emerald-400'
                    : 'text-slate-500'
                }`}
              >
                {stage.label}
              </span>
            </div>
          </div>
        )
      })}
    </div>
  )
}

// ─── Checklist ────────────────────────────────────────────────────────────────

function ChecklistSection({ items }: { items: ChecklistItem[] }) {
  const safeItems = Array.isArray(items) ? items : []
  if (safeItems.length === 0) {
    return (
      <div className="text-sm text-slate-500 italic px-1">
        No checklist items yet. Start a conversation to begin your onboarding.
      </div>
    )
  }

  return (
    <div className="space-y-2">
      {safeItems.map((item, index) => (
        <div
          key={index}
          className={`flex items-start gap-2.5 p-2 rounded-lg transition-colors ${
            item?.completed ? 'bg-emerald-500/5' : 'bg-slate-800/30'
          }`}
        >
          {item?.completed ? (
            <FiCheckCircle className="w-4 h-4 text-emerald-400 mt-0.5 flex-shrink-0" />
          ) : (
            <FiCircle className="w-4 h-4 text-slate-500 mt-0.5 flex-shrink-0" />
          )}
          <span
            className={`text-sm leading-snug ${
              item?.completed ? 'text-emerald-300/80 line-through' : 'text-slate-300'
            }`}
          >
            {item?.task ?? 'Unknown task'}
          </span>
        </div>
      ))}
    </div>
  )
}

// ─── Next Steps ───────────────────────────────────────────────────────────────

function NextStepsSection({
  steps,
  onClickStep,
}: {
  steps: string[]
  onClickStep: (step: string) => void
}) {
  const safeSteps = Array.isArray(steps) ? steps : []
  if (safeSteps.length === 0) return null

  return (
    <div className="space-y-1.5">
      {safeSteps.map((step, index) => (
        <button
          key={index}
          onClick={() => onClickStep(step)}
          className="w-full text-left flex items-center gap-2 p-2 rounded-lg text-sm text-slate-300 hover:bg-blue-500/10 hover:text-blue-300 transition-all duration-200 group"
        >
          <FiChevronRight className="w-3.5 h-3.5 text-blue-400 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
          <span className="leading-snug">{step}</span>
        </button>
      ))}
    </div>
  )
}

// ─── Quick Start Cards ────────────────────────────────────────────────────────

function QuickStartCards({ onSelect }: { onSelect: (text: string) => void }) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center px-6 py-12">
      <div className="max-w-2xl w-full text-center mb-10">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500/20 to-emerald-500/20 border border-blue-500/20 flex items-center justify-center mx-auto mb-5">
          <FiStar className="w-8 h-8 text-blue-400" />
        </div>
        <h2 className="text-2xl font-bold text-white mb-2">Welcome to Your Onboarding</h2>
        <p className="text-slate-400 text-sm max-w-md mx-auto">
          I am here to guide you through every step of your onboarding process. Choose a topic below or type your own question to get started.
        </p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-w-2xl w-full">
        {QUICK_CARDS.map((card) => {
          const Icon = card.icon
          return (
            <button
              key={card.text}
              onClick={() => onSelect(card.text)}
              className="flex items-center gap-3 p-4 rounded-xl border border-slate-700/60 bg-slate-800/40 hover:bg-slate-700/50 hover:border-blue-500/30 transition-all duration-200 text-left group"
            >
              <div className="w-9 h-9 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center flex-shrink-0 group-hover:bg-blue-500/20 transition-colors">
                <Icon className="w-4 h-4 text-blue-400" />
              </div>
              <span className="text-sm text-slate-300 group-hover:text-white transition-colors">
                {card.text}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

// ─── Chat Message Bubble ──────────────────────────────────────────────────────

function ChatBubble({ message }: { message: ChatMessage }) {
  if (message.role === 'user') {
    return (
      <div className="flex justify-end mb-4">
        <div className="max-w-[70%]">
          <div className="bg-blue-600 text-white px-4 py-3 rounded-2xl rounded-br-md shadow-lg shadow-blue-600/10">
            <p className="text-sm leading-relaxed">{message.text}</p>
          </div>
          <div className="text-[10px] text-slate-500 mt-1 text-right pr-1">{message.timestamp}</div>
        </div>
      </div>
    )
  }

  if (message.role === 'error') {
    return (
      <div className="flex justify-start mb-4">
        <div className="max-w-[75%]">
          <div className="bg-red-900/30 border border-red-500/30 text-red-300 px-4 py-3 rounded-2xl rounded-bl-md">
            <p className="text-sm">{message.text}</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex justify-start mb-4">
      <div className="flex gap-3 max-w-[80%]">
        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-emerald-500 flex items-center justify-center flex-shrink-0 mt-1">
          <FiCpu className="w-4 h-4 text-white" />
        </div>
        <div className="flex-1">
          <div className="bg-slate-800/80 border border-slate-700/50 px-4 py-3 rounded-2xl rounded-bl-md shadow-sm">
            {renderMarkdown(message.text)}
            {Array.isArray(message.files) && message.files.length > 0 && (
              <div className="mt-3 pt-3 border-t border-slate-700/50 space-y-2">
                {message.files.map((file, idx) => (
                  <a
                    key={idx}
                    href={file.file_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-sm text-blue-400 hover:text-blue-300 transition-colors"
                  >
                    <FiFileText className="w-4 h-4 flex-shrink-0" />
                    <span className="underline underline-offset-2">{file.name ?? `File ${idx + 1}`}</span>
                  </a>
                ))}
              </div>
            )}
          </div>
          <div className="text-[10px] text-slate-500 mt-1 pl-1">{message.timestamp}</div>
        </div>
      </div>
    </div>
  )
}

// ─── Error Boundary ───────────────────────────────────────────────────────────

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-900 text-white">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-slate-400 mb-4 text-sm">{this.state.error}</p>
            <button
              onClick={() => this.setState({ hasError: false, error: '' })}
              className="px-4 py-2 bg-blue-600 text-white rounded-md text-sm hover:bg-blue-500 transition-colors"
            >
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function Page() {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [currentStage, setCurrentStage] = useState('welcome')
  const [progress, setProgress] = useState(0)
  const [checklist, setChecklist] = useState<ChecklistItem[]>([])
  const [nextSteps, setNextSteps] = useState<string[]>([])
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [sampleData, setSampleData] = useState(false)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  const chatEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const userIdRef = useRef<string>('')
  const sessionIdRef = useRef<string>('')

  useEffect(() => {
    userIdRef.current = crypto.randomUUID()
    sessionIdRef.current = crypto.randomUUID()
  }, [])

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  // Sample data handling
  const displayMessages = sampleData && messages.length === 0 ? SAMPLE_MESSAGES : messages
  const displayStage = sampleData && messages.length === 0 ? 'paperwork' : currentStage
  const displayProgress = sampleData && messages.length === 0 ? 25 : progress
  const displayChecklist =
    sampleData && messages.length === 0
      ? (SAMPLE_MESSAGES.find((m) => m.role === 'agent' && Array.isArray(m.checklist_items))
          ?.checklist_items ?? [])
      : checklist
  const displayNextSteps =
    sampleData && messages.length === 0
      ? (SAMPLE_MESSAGES.find((m) => m.role === 'agent' && Array.isArray(m.next_steps))
          ?.next_steps ?? [])
      : nextSteps

  const getStageLabel = (stageKey: string) => {
    const found = STAGES.find((s) => s.key === stageKey)
    return found ? found.label : 'Onboarding'
  }

  const sendMessage = useCallback(
    async (text: string) => {
      if (!text.trim() || loading) return

      const userMsg: ChatMessage = {
        id: crypto.randomUUID(),
        role: 'user',
        text: text.trim(),
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      }

      setMessages((prev) => [...prev, userMsg])
      setInput('')
      setLoading(true)
      setActiveAgentId(AGENT_ID)

      try {
        const result = await callAIAgent(text.trim(), AGENT_ID, {
          user_id: userIdRef.current,
          session_id: sessionIdRef.current,
        })

        if (result.success) {
          const data = result?.response?.result

          const responseText =
            typeof data?.response_text === 'string'
              ? data.response_text
              : typeof result?.response?.message === 'string'
              ? result.response.message
              : 'I received your message but could not generate a detailed response. Please try again.'

          const stage =
            typeof data?.onboarding_stage === 'string' ? data.onboarding_stage : currentStage
          const checklistItems = Array.isArray(data?.checklist_items) ? data.checklist_items : checklist
          const steps = Array.isArray(data?.next_steps) ? data.next_steps : nextSteps
          const progressPct =
            typeof data?.progress_percentage === 'number' ? data.progress_percentage : progress

          setCurrentStage(stage)
          setChecklist(checklistItems)
          setNextSteps(steps)
          setProgress(progressPct)

          const files = Array.isArray(result?.module_outputs?.artifact_files)
            ? result.module_outputs!.artifact_files.map((f: any) => ({
                file_url: f?.file_url ?? '',
                name: f?.name ?? undefined,
              }))
            : []

          const agentMsg: ChatMessage = {
            id: crypto.randomUUID(),
            role: 'agent',
            text: responseText,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            onboarding_stage: stage,
            checklist_items: checklistItems,
            next_steps: steps,
            progress_percentage: progressPct,
            files: files.length > 0 ? files : undefined,
          }

          setMessages((prev) => [...prev, agentMsg])
        } else {
          const errorMsg: ChatMessage = {
            id: crypto.randomUUID(),
            role: 'error',
            text: result?.error ?? 'An unexpected error occurred. Please try again.',
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          }
          setMessages((prev) => [...prev, errorMsg])
        }
      } catch (err) {
        const errorMsg: ChatMessage = {
          id: crypto.randomUUID(),
          role: 'error',
          text: err instanceof Error ? err.message : 'A network error occurred. Please try again.',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        }
        setMessages((prev) => [...prev, errorMsg])
      } finally {
        setLoading(false)
        setActiveAgentId(null)
      }
    },
    [loading, currentStage, checklist, nextSteps, progress]
  )

  const handleSend = () => {
    sendMessage(input)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const handleQuickAction = (text: string) => {
    sendMessage(text)
  }

  const handleNextStepClick = (step: string) => {
    setInput(step)
    inputRef.current?.focus()
  }

  const showQuickStart = displayMessages.length === 0

  return (
    <ErrorBoundary>
      <div className="h-screen flex bg-slate-900 text-slate-100 overflow-hidden">
        {/* Mobile sidebar overlay */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 bg-black/60 z-30 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* ── Sidebar ── */}
        <aside
          className={`fixed lg:relative z-40 h-full w-[300px] flex-shrink-0 bg-slate-850 border-r border-slate-700/50 flex flex-col transition-transform duration-300 lg:translate-x-0 ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
          style={{ backgroundColor: 'rgb(17, 24, 39)' }}
        >
          {/* App Header */}
          <div className="p-5 border-b border-slate-700/50">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-blue-500 to-emerald-500 flex items-center justify-center">
                  <HiOutlineOfficeBuilding className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h1 className="font-bold text-sm text-white leading-tight">HR Onboarding</h1>
                  <p className="text-[10px] text-slate-500 uppercase tracking-wider">Assistant</p>
                </div>
              </div>
              <button
                className="lg:hidden p-1.5 rounded-md hover:bg-slate-700/50 text-slate-400"
                onClick={() => setSidebarOpen(false)}
              >
                <FiX className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Scrollable sidebar content */}
          <ScrollArea className="flex-1">
            <div className="p-5 space-y-6">
              {/* Progress Ring */}
              <div className="flex flex-col items-center">
                <ProgressRing percentage={displayProgress} />
                <p className="text-xs text-slate-400 mt-2">Onboarding Progress</p>
              </div>

              {/* Stage Stepper */}
              <div>
                <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
                  Onboarding Stages
                </h3>
                <StageStepper currentStage={displayStage} />
              </div>

              {/* Checklist */}
              <div>
                <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
                  Checklist
                </h3>
                <ChecklistSection items={displayChecklist} />
              </div>

              {/* Next Steps */}
              {(displayNextSteps?.length ?? 0) > 0 && (
                <div>
                  <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
                    Suggested Next Steps
                  </h3>
                  <NextStepsSection steps={displayNextSteps} onClickStep={handleNextStepClick} />
                </div>
              )}
            </div>
          </ScrollArea>

          {/* Sample Data Toggle + Agent Info */}
          <div className="p-4 border-t border-slate-700/50 space-y-3">
            {/* Sample Data Toggle */}
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-400">Sample Data</span>
              <button
                onClick={() => setSampleData((prev) => !prev)}
                className={`relative w-10 h-5 rounded-full transition-colors duration-200 ${
                  sampleData ? 'bg-blue-500' : 'bg-slate-600'
                }`}
              >
                <span
                  className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform duration-200 ${
                    sampleData ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* Agent Status */}
            <div className="flex items-center gap-2 p-2 rounded-lg bg-slate-800/50 border border-slate-700/30">
              <div
                className={`w-2 h-2 rounded-full flex-shrink-0 ${
                  activeAgentId ? 'bg-blue-400 animate-pulse' : 'bg-emerald-400'
                }`}
              />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium text-slate-300 truncate">{AGENT_NAME}</p>
                <p className="text-[10px] text-slate-500 truncate">
                  {activeAgentId ? 'Processing...' : 'Ready'}
                </p>
              </div>
            </div>
          </div>
        </aside>

        {/* ── Main Content ── */}
        <main className="flex-1 flex flex-col min-w-0">
          {/* Chat Header */}
          <header className="flex items-center justify-between px-5 py-3 border-b border-slate-700/50 bg-slate-900/80 backdrop-blur-sm flex-shrink-0">
            <div className="flex items-center gap-3">
              <button
                className="lg:hidden p-1.5 rounded-md hover:bg-slate-800 text-slate-400"
                onClick={() => setSidebarOpen(true)}
              >
                <FiMenu className="w-5 h-5" />
              </button>
              <div className="flex items-center gap-2">
                <FiMessageCircle className="w-4 h-4 text-blue-400" />
                <h2 className="font-semibold text-sm text-white">
                  {getStageLabel(displayStage)}
                </h2>
              </div>
              <Badge
                variant="outline"
                className="text-[10px] border-blue-500/30 text-blue-400 bg-blue-500/10"
              >
                {displayProgress}% Complete
              </Badge>
            </div>
          </header>

          {/* Chat Area */}
          <div className="flex-1 overflow-y-auto">
            {showQuickStart ? (
              <QuickStartCards onSelect={handleQuickAction} />
            ) : (
              <div className="p-5 max-w-3xl mx-auto">
                {displayMessages.map((msg) => (
                  <ChatBubble key={msg.id} message={msg} />
                ))}

                {/* Typing Indicator */}
                {loading && (
                  <div className="flex justify-start mb-4">
                    <div className="flex gap-3">
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-emerald-500 flex items-center justify-center flex-shrink-0">
                        <FiCpu className="w-4 h-4 text-white" />
                      </div>
                      <div className="bg-slate-800/80 border border-slate-700/50 px-4 py-3 rounded-2xl rounded-bl-md">
                        <div className="flex items-center gap-2">
                          <FiLoader className="w-4 h-4 text-blue-400 animate-spin" />
                          <span className="text-sm text-slate-400">Thinking...</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                <div ref={chatEndRef} />
              </div>
            )}
          </div>

          {/* Input Area */}
          <div className="p-4 border-t border-slate-700/50 bg-slate-900/90 backdrop-blur-sm flex-shrink-0">
            <div className="max-w-3xl mx-auto">
              <div className="flex items-center gap-2 bg-slate-800 border border-slate-700/60 rounded-xl px-4 py-2 focus-within:border-blue-500/50 focus-within:shadow-lg focus-within:shadow-blue-500/5 transition-all duration-200">
                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Ask about your onboarding..."
                  disabled={loading}
                  className="flex-1 bg-transparent text-sm text-white placeholder-slate-500 outline-none py-1.5 disabled:opacity-50"
                />
                <button
                  onClick={handleSend}
                  disabled={loading || !input.trim()}
                  className="w-9 h-9 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:bg-slate-700 disabled:text-slate-500 text-white flex items-center justify-center transition-all duration-200 flex-shrink-0"
                >
                  {loading ? (
                    <FiLoader className="w-4 h-4 animate-spin" />
                  ) : (
                    <FiSend className="w-4 h-4" />
                  )}
                </button>
              </div>
              <p className="text-[10px] text-slate-600 mt-2 text-center">
                Your HR Onboarding Assistant is here to help with paperwork, benefits, policies, IT setup, and more.
              </p>
            </div>
          </div>
        </main>
      </div>
    </ErrorBoundary>
  )
}
