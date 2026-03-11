import React, { useState, useReducer, useMemo, useEffect } from 'react';
import { 
  LayoutDashboard, Users, UserSquare2, BookOpen, Calendar, 
  Clock, CreditCard, GraduationCap, History, Bell, Settings, 
  Menu, X, Search, Plus, Filter, Download, Trash2, Edit2, 
  CheckCircle2, AlertCircle, ChevronRight, MoreVertical,
  Printer, Save, ArrowLeft, TrendingUp, TrendingDown,
  CalendarDays, UserPlus, DollarSign, Megaphone,
  User, Info, Send
} from 'lucide-react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  LineChart, Line, PieChart, Pie, Cell, AreaChart, Area
} from 'recharts';
import { format, subMonths, startOfMonth, endOfMonth, isSameDay, parseISO } from 'date-fns';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/** Utility for Tailwind classes */
function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// --- TYPES ---

type Role = 'Super Admin' | 'Admin' | 'Teacher';
type Status = 'active' | 'inactive' | 'graduated' | 'dropped';
type FeeStatus = 'paid' | 'pending' | 'overdue' | 'partial' | 'waived';
type FeeType = 'tuition' | 'registration' | 'exam' | 'material' | 'late_fee' | 'other';
type PaymentMethod = 'cash' | 'bank_transfer' | 'jazz_cash' | 'easypaisa' | 'cheque' | 'online';

interface FeeStructure {
  id: string;
  courseId: string;
  courseName: string;
  registrationFee: number;
  monthlyFee: number;
  examFee: number;
  materialFee: number;
  lateFeePerDay: number;
  lateFeeGraceDays: number;
  discountSlabs: { label: string; percent: number }[];
}

interface FeeTransaction {
  id: string;
  receiptNo: string;
  studentId: string;
  studentName: string;
  fatherName: string;
  courseId: string;
  courseName: string;
  batchId: string;
  batchName: string;
  feeType: FeeType;
  month: string;
  dueDate: string;
  paidDate: string | null;
  originalAmount: number;
  discountType: string;
  discountPercent: number;
  discountAmount: number;
  lateFeeAmount: number;
  finalAmount: number;
  amountPaid: number;
  balance: number;
  status: FeeStatus;
  paymentMethod: PaymentMethod;
  bankDetails?: {
    bankName?: string;
    accountNo?: string;
    chequeNo?: string;
    transactionRef?: string;
  };
  collectedBy: string;
  notes: string;
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
  editHistory: {
    editedAt: string;
    editedBy: string;
    reason: string;
    changes: { field: string; oldValue: any; newValue: any }[];
  }[];
}

interface FeeReminder {
  id: string;
  studentId: string;
  transactionId: string;
  reminderDate: string;
  method: 'manual' | 'auto';
  note: string;
  sentBy: string;
  sentAt: string;
}

interface FeeWaiver {
  id: string;
  transactionId: string;
  studentId: string;
  amount: number;
  reason: string;
  approvedBy: string;
  approvedAt: string;
}

interface Academy {
  name: string;
  logo: string;
  address: string;
  phone: string;
  email: string;
  estYear: string;
}

interface Student {
  id: string;
  enrollmentNo: string;
  name: string;
  fatherName: string;
  cnic: string;
  dob: string;
  gender: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  courseId: string;
  batchId: string;
  enrollmentDate: string;
  status: Status;
  feePlan: 'monthly' | 'quarterly' | 'full';
  discount: number;
  referredBy: string;
  emergencyContact: { name: string; phone: string; relation: string };
  notes: string;
}

interface Teacher {
  id: string;
  employeeNo: string;
  name: string;
  phone: string;
  email: string;
  specialization: string;
  status: 'active' | 'on-leave' | 'resigned';
  salary: number;
  assignedCourses: string[];
}

interface Course {
  id: string;
  name: string;
  code: string;
  duration: number;
  totalFee: number;
  monthlyFee: number;
}

interface Batch {
  id: string;
  name: string;
  courseId: string;
  teacherId: string;
  startDate: string;
  status: 'upcoming' | 'ongoing' | 'completed';
  schedule: { days: string[]; startTime: string; endTime: string };
}

interface Session {
  id: string;
  batchId: string;
  date: string;
  topic: string;
  homework: string;
  attendance: { studentId: string; status: 'present' | 'absent' | 'late' | 'excused' }[];
}

interface Fee {
  id: string;
  studentId: string;
  amount: number;
  month: string;
  dueDate: string;
  paidDate?: string;
  status: FeeStatus;
  receiptNo?: string;
  paymentMethod?: 'Cash' | 'Bank Transfer' | 'Check' | 'Online';
}

interface Exam {
  id: string;
  name: string;
  batchId: string;
  date: string;
  totalMarks: number;
}

interface Result {
  id: string;
  examId: string;
  studentId: string;
  marksObtained: number;
}

interface ActivityLog {
  id: string;
  timestamp: string;
  userName: string;
  action: string;
  module: string;
  entityName: string;
  changes?: { field: string; oldValue: any; newValue: any }[];
}

interface AppState {
  academy: Academy;
  students: Student[];
  teachers: Teacher[];
  courses: Course[];
  batches: Batch[];
  sessions: Session[];
  feeStructures: FeeStructure[];
  feeTransactions: FeeTransaction[];
  feeReminders: FeeReminder[];
  feeWaivers: FeeWaiver[];
  exams: Exam[];
  results: Result[];
  activityLog: ActivityLog[];
  notifications: any[];
  currentUser: { name: string; role: Role; id: string };
}

// --- INITIAL STATE & SEED DATA ---

const INITIAL_STATE: AppState = {
  academy: {
    name: "Bright Future Academy",
    logo: "BFA",
    address: "123 Education St, Knowledge City",
    phone: "+1 234 567 890",
    email: "contact@brightfuture.edu",
    estYear: "2015"
  },
  currentUser: { id: 'admin-1', name: "Admin User", role: "Super Admin" },
  students: [
    { id: 's1', enrollmentNo: 'STU001', name: 'John Doe', fatherName: 'Richard Doe', cnic: '123-456-789', dob: '2005-05-15', gender: 'Male', phone: '555-0101', email: 'john@example.com', address: 'Main St', city: 'Techville', courseId: 'c1', batchId: 'b1', enrollmentDate: '2023-01-10', status: 'active', feePlan: 'monthly', discount: 0, referredBy: 'Direct', emergencyContact: { name: 'Richard', phone: '555-0102', relation: 'Father' }, notes: '' },
    { id: 's2', enrollmentNo: 'STU002', name: 'Jane Smith', fatherName: 'William Smith', cnic: '123-456-790', dob: '2006-08-22', gender: 'Female', phone: '555-0103', email: 'jane@example.com', address: 'Oak Ave', city: 'Techville', courseId: 'c1', batchId: 'b1', enrollmentDate: '2023-01-12', status: 'active', feePlan: 'monthly', discount: 10, referredBy: 'Friend', emergencyContact: { name: 'William', phone: '555-0104', relation: 'Father' }, notes: '' },
  ],
  teachers: [
    { id: 't1', employeeNo: 'TCH001', name: 'Dr. Alan Turing', phone: '555-9999', email: 'alan@academy.com', specialization: 'Computer Science', status: 'active', salary: 5000, assignedCourses: ['c1'] },
    { id: 't2', employeeNo: 'TCH002', name: 'Grace Hopper', phone: '555-8888', email: 'grace@academy.com', specialization: 'Software Engineering', status: 'active', salary: 4800, assignedCourses: ['c1'] },
    { id: 't3', employeeNo: 'TCH003', name: 'Margaret Hamilton', phone: '555-7777', email: 'margaret@academy.com', specialization: 'Systems Design', status: 'active', salary: 5200, assignedCourses: ['c1'] },
    { id: 't4', employeeNo: 'TCH004', name: 'John von Neumann', phone: '555-6666', email: 'john@academy.com', specialization: 'Mathematics', status: 'active', salary: 5500, assignedCourses: ['c1'] },
  ],
  courses: [
    { id: 'c1', name: 'Web Development', code: 'WD101', duration: 6, totalFee: 1200, monthlyFee: 200 },
    { id: 'c2', name: 'Graphic Design', code: 'GD101', duration: 4, totalFee: 800, monthlyFee: 200 },
    { id: 'c3', name: 'English Speaking', code: 'ES101', duration: 3, totalFee: 450, monthlyFee: 150 },
  ],
  batches: [
    { id: 'b1', name: 'WD-Batch-A', courseId: 'c1', teacherId: 't1', startDate: '2023-02-01', status: 'ongoing', schedule: { days: ['Mon', 'Wed', 'Fri'], startTime: '10:00', endTime: '12:00' } },
    { id: 'b2', name: 'GD-Batch-Alpha', courseId: 'c2', teacherId: 't3', startDate: '2023-03-15', status: 'ongoing', schedule: { days: ['Tue', 'Thu'], startTime: '14:00', endTime: '16:00' } },
    { id: 'b3', name: 'ES-Batch-1', courseId: 'c3', teacherId: 't4', startDate: '2023-04-01', status: 'upcoming', schedule: { days: ['Sat', 'Sun'], startTime: '09:00', endTime: '11:00' } },
  ],
  sessions: [
    { id: 'sess1', batchId: 'b1', date: '2023-03-01', topic: 'Introduction to HTML', homework: 'Create a basic profile page', attendance: [{ studentId: 's1', status: 'present' }, { studentId: 's2', status: 'present' }] },
    { id: 'sess2', batchId: 'b1', date: '2023-03-03', topic: 'CSS Box Model', homework: 'Style the profile page', attendance: [{ studentId: 's1', status: 'present' }, { studentId: 's2', status: 'absent' }] },
  ],
  feeStructures: [
    { id: 'fs1', courseId: 'c1', courseName: 'Web Development', registrationFee: 1000, monthlyFee: 5000, examFee: 500, materialFee: 1000, lateFeePerDay: 50, lateFeeGraceDays: 5, discountSlabs: [{ label: 'Sibling', percent: 10 }, { label: 'Merit', percent: 15 }] },
    { id: 'fs2', courseId: 'c2', courseName: 'Graphic Design', registrationFee: 1000, monthlyFee: 4000, examFee: 500, materialFee: 800, lateFeePerDay: 50, lateFeeGraceDays: 5, discountSlabs: [{ label: 'Sibling', percent: 10 }] },
    { id: 'fs3', courseId: 'c3', courseName: 'English Speaking', registrationFee: 500, monthlyFee: 2500, examFee: 300, materialFee: 500, lateFeePerDay: 30, lateFeeGraceDays: 3, discountSlabs: [] },
  ],
  feeTransactions: [
    {
      id: 'ft1', receiptNo: 'RCP-2025-0001', studentId: 's1', studentName: 'John Doe', fatherName: 'Richard Doe', courseId: 'c1', courseName: 'Web Development', batchId: 'b1', batchName: 'WD-Batch-A',
      feeType: 'tuition', month: 'March 2025', dueDate: '2025-03-05', paidDate: '2025-03-04', originalAmount: 5000, discountType: 'None', discountPercent: 0, discountAmount: 0, lateFeeAmount: 0, finalAmount: 5000, amountPaid: 5000, balance: 0, status: 'paid', paymentMethod: 'cash', collectedBy: 'Admin', notes: '', isDeleted: false, createdAt: '2025-03-01T10:00:00Z', updatedAt: '2025-03-04T11:00:00Z', editHistory: []
    },
    {
      id: 'ft2', receiptNo: 'RCP-2025-0002', studentId: 's2', studentName: 'Jane Smith', fatherName: 'William Smith', courseId: 'c1', courseName: 'Web Development', batchId: 'b1', batchName: 'WD-Batch-A',
      feeType: 'tuition', month: 'March 2025', dueDate: '2025-03-05', paidDate: null, originalAmount: 5000, discountType: 'Sibling', discountPercent: 10, discountAmount: 500, lateFeeAmount: 0, finalAmount: 4500, amountPaid: 0, balance: 4500, status: 'pending', paymentMethod: 'cash', collectedBy: 'Admin', notes: '', isDeleted: false, createdAt: '2025-03-01T10:00:00Z', updatedAt: '2025-03-01T10:00:00Z', editHistory: []
    },
    {
      id: 'ft3', receiptNo: 'RCP-2025-0003', studentId: 's1', studentName: 'John Doe', fatherName: 'Richard Doe', courseId: 'c1', courseName: 'Web Development', batchId: 'b1', batchName: 'WD-Batch-A',
      feeType: 'tuition', month: 'February 2025', dueDate: '2025-02-05', paidDate: '2025-02-10', originalAmount: 5000, discountType: 'None', discountPercent: 0, discountAmount: 0, lateFeeAmount: 100, finalAmount: 5100, amountPaid: 5100, balance: 0, status: 'paid', paymentMethod: 'bank_transfer', collectedBy: 'Admin', notes: 'Paid late with fee', isDeleted: false, createdAt: '2025-02-01T10:00:00Z', updatedAt: '2025-02-10T15:00:00Z', editHistory: []
    }
  ],
  feeReminders: [],
  feeWaivers: [],
  exams: [
    { id: 'ex1', name: 'HTML/CSS Basics', batchId: 'b1', date: '2023-03-15', totalMarks: 100 },
  ],
  results: [
    { id: 'r1', examId: 'ex1', studentId: 's1', marksObtained: 85 },
    { id: 'r2', examId: 'ex1', studentId: 's2', marksObtained: 92 },
  ],
  activityLog: [],
  notifications: []
};

// --- REDUCER ---

type Action = 
  | { type: 'ADD_STUDENT'; payload: Student }
  | { type: 'UPDATE_STUDENT'; payload: Student }
  | { type: 'DELETE_STUDENT'; payload: string }
  | { type: 'ADD_TEACHER'; payload: Teacher }
  | { type: 'UPDATE_TEACHER'; payload: Teacher }
  | { type: 'ADD_COURSE'; payload: Course }
  | { type: 'ADD_BATCH'; payload: Batch }
  | { type: 'ADD_FEE_TRANSACTION'; payload: FeeTransaction }
  | { type: 'UPDATE_FEE_TRANSACTION'; payload: FeeTransaction }
  | { type: 'ADD_FEE_STRUCTURE'; payload: FeeStructure }
  | { type: 'UPDATE_FEE_STRUCTURE'; payload: FeeStructure }
  | { type: 'ADD_FEE_REMINDER'; payload: FeeReminder }
  | { type: 'ADD_FEE_WAIVER'; payload: FeeWaiver }
  | { type: 'ADD_SESSION'; payload: Session }
  | { type: 'ADD_EXAM'; payload: Exam }
  | { type: 'ADD_RESULT'; payload: Result }
  | { type: 'ADD_LOG'; payload: Omit<ActivityLog, 'id' | 'timestamp' | 'userName'> };

function appReducer(state: AppState, action: Action): AppState {
  const timestamp = new Date().toISOString();
  const logAction = (actionType: string, module: string, entityName: string, changes?: any[]) => {
    const newLog: ActivityLog = {
      id: Math.random().toString(36).substr(2, 9),
      timestamp,
      userName: state.currentUser.name,
      action: actionType,
      module,
      entityName,
      changes
    };
    return [newLog, ...state.activityLog].slice(0, 500);
  };

  switch (action.type) {
    case 'ADD_STUDENT':
      return { ...state, students: [...state.students, action.payload], activityLog: logAction('CREATED', 'Students', action.payload.name) };
    case 'UPDATE_STUDENT':
      return { ...state, students: state.students.map(s => s.id === action.payload.id ? action.payload : s), activityLog: logAction('UPDATED', 'Students', action.payload.name) };
    case 'DELETE_STUDENT':
      const student = state.students.find(s => s.id === action.payload);
      return { ...state, students: state.students.filter(s => s.id !== action.payload), activityLog: logAction('DELETED', 'Students', student?.name || 'Unknown') };
    case 'ADD_TEACHER':
      return { ...state, teachers: [...state.teachers, action.payload], activityLog: logAction('CREATED', 'Teachers', action.payload.name) };
    case 'UPDATE_TEACHER':
      return { ...state, teachers: state.teachers.map(t => t.id === action.payload.id ? action.payload : t), activityLog: logAction('UPDATED', 'Teachers', action.payload.name) };
    case 'ADD_COURSE':
      return { ...state, courses: [...state.courses, action.payload], activityLog: logAction('CREATED', 'Courses', action.payload.name) };
    case 'ADD_BATCH':
      return { ...state, batches: [...state.batches, action.payload], activityLog: logAction('CREATED', 'Batches', action.payload.name) };
    case 'ADD_FEE_TRANSACTION':
      return { ...state, feeTransactions: [...state.feeTransactions, action.payload], activityLog: logAction('FEE_CREATED', 'Fees', action.payload.studentName) };
    case 'UPDATE_FEE_TRANSACTION':
      return { ...state, feeTransactions: state.feeTransactions.map(f => f.id === action.payload.id ? action.payload : f), activityLog: logAction('FEE_EDITED', 'Fees', action.payload.studentName) };
    case 'ADD_FEE_STRUCTURE':
      return { ...state, feeStructures: [...state.feeStructures, action.payload], activityLog: logAction('CREATED', 'Settings', action.payload.courseName) };
    case 'UPDATE_FEE_STRUCTURE':
      return { ...state, feeStructures: state.feeStructures.map(fs => fs.id === action.payload.id ? action.payload : fs), activityLog: logAction('UPDATED', 'Settings', action.payload.courseName) };
    case 'ADD_FEE_REMINDER':
      return { ...state, feeReminders: [...state.feeReminders, action.payload], activityLog: logAction('REMINDER_SENT', 'Fees', action.payload.studentId) };
    case 'ADD_FEE_WAIVER':
      return { ...state, feeWaivers: [...state.feeWaivers, action.payload], activityLog: logAction('WAIVER_APPLIED', 'Fees', action.payload.studentId) };
    case 'ADD_SESSION':
      const batch = state.batches.find(b => b.id === action.payload.batchId);
      return { ...state, sessions: [...state.sessions, action.payload], activityLog: logAction('SESSION_MARKED', 'Sessions', batch?.name || 'Unknown') };
    case 'ADD_EXAM':
      return { ...state, exams: [...state.exams, action.payload], activityLog: logAction('CREATED', 'Exams', action.payload.name) };
    case 'ADD_RESULT':
      const resStudent = state.students.find(s => s.id === action.payload.studentId);
      return { ...state, results: [...state.results, action.payload], activityLog: logAction('RESULT_ENTERED', 'Exams', resStudent?.name || 'Unknown') };
    case 'ADD_LOG':
      return { ...state, activityLog: [{ ...action.payload, id: Math.random().toString(36).substr(2, 9), timestamp, userName: state.currentUser.name }, ...state.activityLog] };
    default:
      return state;
  }
}

// --- COMPONENTS ---

const Card = ({ children, className, ...props }: { children: React.ReactNode; className?: string } & React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn("bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden", className)} {...props}>
    {children}
  </div>
);

const Button = ({ 
  children, 
  variant = 'primary', 
  size = 'md', 
  className, 
  ...props 
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'danger' | 'ghost'; size?: 'sm' | 'md' | 'lg' }) => {
  const variants = {
    primary: 'bg-blue-600 text-white hover:bg-blue-700',
    secondary: 'bg-slate-100 text-slate-700 hover:bg-slate-200',
    danger: 'bg-red-600 text-white hover:bg-red-700',
    ghost: 'bg-transparent text-slate-600 hover:bg-slate-100'
  };
  const sizes = {
    sm: 'px-3 py-1.5 text-xs',
    md: 'px-4 py-2 text-sm',
    lg: 'px-6 py-3 text-base'
  };
  return (
    <button className={cn("inline-flex items-center justify-center rounded-lg font-medium transition-colors disabled:opacity-50", variants[variant], sizes[size], className)} {...props}>
      {children}
    </button>
  );
};

const Input = ({ label, error, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { label?: string; error?: string }) => (
  <div className="space-y-1">
    {label && <label className="text-xs font-semibold text-slate-700 uppercase tracking-wider">{label}</label>}
    <input className={cn("w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all", error && "border-red-500")} {...props} />
    {error && <p className="text-xs text-red-500 mt-1">{error}</p>}
  </div>
);

const Select = ({ label, options, children, ...props }: React.SelectHTMLAttributes<HTMLSelectElement> & { label?: string; options?: { label: string; value: string }[] }) => (
  <div className="space-y-1">
    {label && <label className="text-xs font-semibold text-slate-700 uppercase tracking-wider">{label}</label>}
    <select className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all" {...props}>
      {options ? options.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>) : children}
    </select>
  </div>
);

const Modal = ({ isOpen, onClose, title, children }: { isOpen: boolean; onClose: () => void; title: string; children: React.ReactNode }) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={onClose} />
      <Card className="relative w-full max-w-lg animate-in zoom-in-95 duration-200">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-bold text-slate-900">{title}</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X size={20} /></button>
        </div>
        <div className="p-6">{children}</div>
      </Card>
    </div>
  );
};

const Toast = ({ message, type = 'success', onClose }: { message: string; type?: 'success' | 'error' | 'warning'; onClose: () => void }) => {
  useEffect(() => {
    const timer = setTimeout(onClose, 3000);
    return () => clearTimeout(timer);
  }, [onClose]);

  const icons = {
    success: <CheckCircle2 className="text-emerald-500" size={18} />,
    error: <AlertCircle className="text-red-500" size={18} />,
    warning: <AlertCircle className="text-amber-500" size={18} />
  };

  return (
    <div className="fixed bottom-6 right-6 z-[110] flex items-center gap-3 px-4 py-3 bg-white shadow-xl border border-slate-100 rounded-xl animate-in slide-in-from-bottom-4 duration-300">
      {icons[type]}
      <p className="text-sm font-medium text-slate-700">{message}</p>
      <button onClick={onClose} className="text-slate-400 hover:text-slate-600 ml-2"><X size={14} /></button>
    </div>
  );
};

// --- MAIN APP ---

export default function App() {
  const [state, dispatch] = useReducer(appReducer, INITIAL_STATE);
  const [currentView, setCurrentView] = useState('dashboard');
  const [feeSubView, setFeeSubView] = useState('fees-dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [modals, setModals] = useState<{ student: boolean; fee: boolean }>({ student: false, fee: false });
  const [studentSearch, setStudentSearch] = useState('');
  const [teacherSearch, setTeacherSearch] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [profileTab, setProfileTab] = useState<'overview' | 'ledger' | 'attendance' | 'exams'>('overview');
  const [ledgerSearch, setLedgerSearch] = useState('');
  const [collectFeeStudentId, setCollectFeeStudentId] = useState('');
  const [feeType, setFeeType] = useState<FeeType>('tuition');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [amountPaid, setAmountPaid] = useState('');
  const [discountLabel, setDiscountLabel] = useState('');
  const [month, setMonth] = useState(format(new Date(), 'MMMM yyyy'));
  const [feeLedgerSearch, setFeeLedgerSearch] = useState('');

  const showToast = (message: string, type: 'success' | 'error' = 'success') => setToast({ message, type });

  const handleAddStudent = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const newStudent: Student = {
      id: Math.random().toString(36).substr(2, 9),
      enrollmentNo: `STU${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`,
      name: formData.get('name') as string,
      fatherName: formData.get('fatherName') as string,
      cnic: formData.get('cnic') as string,
      dob: formData.get('dob') as string,
      gender: formData.get('gender') as string,
      phone: formData.get('phone') as string,
      email: formData.get('email') as string,
      address: formData.get('address') as string,
      city: formData.get('city') as string,
      courseId: formData.get('courseId') as string,
      batchId: formData.get('batchId') as string,
      enrollmentDate: new Date().toISOString().split('T')[0],
      status: 'active',
      feePlan: 'monthly',
      discount: 0,
      referredBy: 'Direct',
      emergencyContact: { name: '', phone: '', relation: '' },
      notes: ''
    };
    dispatch({ type: 'ADD_STUDENT', payload: newStudent });
    setModals({ ...modals, student: false });
    showToast('Student added successfully');
  };

  const handleCollectFee = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const newFee: Fee = {
      id: Math.random().toString(36).substr(2, 9),
      studentId: formData.get('studentId') as string,
      amount: Number(formData.get('amount')),
      month: formData.get('month') as string,
      dueDate: new Date().toISOString().split('T')[0],
      paidDate: new Date().toISOString().split('T')[0],
      status: 'paid',
      receiptNo: `REC-${Math.floor(Math.random() * 10000).toString().padStart(4, '0')}`,
      paymentMethod: formData.get('paymentMethod') as any || 'Cash'
    };
    dispatch({ type: 'ADD_FEE', payload: newFee });
    setModals({ ...modals, fee: false });
    showToast('Fee collected successfully');
  };

  // Stats calculations
  const stats = useMemo(() => {
    const activeStudents = state.students.filter(s => s.status === 'active').length;
    const totalRevenue = state.feeTransactions.reduce((acc, f) => acc + (f.status === 'paid' ? f.amountPaid : 0), 0);
    const pendingFees = state.feeTransactions.reduce((acc, f) => acc + (f.status === 'pending' || f.status === 'overdue' ? f.balance : 0), 0);
    return {
      totalStudents: state.students.length,
      activeStudents,
      totalTeachers: state.teachers.length,
      activeBatches: state.batches.filter(b => b.status === 'ongoing').length,
      totalRevenue,
      pendingFees,
      attendanceRate: 85 // Mock for now
    };
  }, [state]);

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'students', label: 'Students', icon: Users },
    { id: 'teachers', label: 'Teachers', icon: UserSquare2 },
    { id: 'batches', label: 'Courses & Batches', icon: BookOpen },
    { id: 'sessions', label: 'Sessions', icon: Clock },
    { id: 'attendance', label: 'Attendance', icon: CheckCircle2 },
    { id: 'fees', label: 'Fees Management', icon: CreditCard },
    { id: 'exams', label: 'Exams & Results', icon: GraduationCap },
    { id: 'timetable', label: 'Timetable', icon: CalendarDays },
    { id: 'audit', label: 'Audit Log', icon: History },
    { id: 'announcements', label: 'Announcements', icon: Megaphone },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const renderDashboard = () => (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4 flex items-center gap-4">
          <div className="p-3 bg-blue-50 text-blue-600 rounded-lg"><Users size={24} /></div>
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase">Total Students</p>
            <h3 className="text-2xl font-bold text-slate-900">{stats.totalStudents}</h3>
            <p className="text-[10px] text-green-600 font-medium">{stats.activeStudents} Active</p>
          </div>
        </Card>
        <Card className="p-4 flex items-center gap-4">
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-lg"><DollarSign size={24} /></div>
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase">Revenue</p>
            <h3 className="text-2xl font-bold text-slate-900">₨ {stats.totalRevenue.toLocaleString()}</h3>
            <p className="text-[10px] text-slate-500 font-medium">This Month</p>
          </div>
        </Card>
        <Card className="p-4 flex items-center gap-4">
          <div className="p-3 bg-amber-50 text-amber-600 rounded-lg"><Clock size={24} /></div>
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase">Attendance</p>
            <h3 className="text-2xl font-bold text-slate-900">{stats.attendanceRate}%</h3>
            <p className="text-[10px] text-slate-500 font-medium">Avg. Today</p>
          </div>
        </Card>
        <Card className="p-4 flex items-center gap-4">
          <div className="p-3 bg-rose-50 text-rose-600 rounded-lg"><AlertCircle size={24} /></div>
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase">Pending Fees</p>
            <h3 className="text-2xl font-bold text-slate-900">₨ {stats.pendingFees.toLocaleString()}</h3>
            <p className="text-[10px] text-rose-600 font-medium">12 Defaulters</p>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-bold text-slate-900">Enrollment Trend</h3>
            <Select options={[{label: 'Last 6 Months', value: '6'}, {label: 'Last 12 Months', value: '12'}]} className="w-32" />
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={[
                { name: 'Jan', students: 40 }, { name: 'Feb', students: 30 }, { name: 'Mar', students: 20 },
                { name: 'Apr', students: 27 }, { name: 'May', students: 18 }, { name: 'Jun', students: 23 },
              ]}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 12, fill: '#64748b'}} />
                <YAxis axisLine={false} tickLine={false} tick={{fontSize: 12, fill: '#64748b'}} />
                <Tooltip cursor={{fill: '#f8fafc'}} contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}} />
                <Bar dataKey="students" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-6">
          <h3 className="font-bold text-slate-900 mb-6">Course Distribution</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={[
                  { name: 'Web Dev', value: 400 }, { name: 'Design', value: 300 }, { name: 'English', value: 300 },
                ]} innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value">
                  <Cell fill="#3b82f6" />
                  <Cell fill="#10b981" />
                  <Cell fill="#f59e0b" />
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-2 mt-4">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-blue-500" /> Web Development</span>
              <span className="font-bold">40%</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-emerald-500" /> Graphic Design</span>
              <span className="font-bold">30%</span>
            </div>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-slate-900">Recent Activity</h3>
            <Button variant="ghost" size="sm" onClick={() => setCurrentView('audit')}>View All</Button>
          </div>
          <div className="space-y-4">
            {state.activityLog.slice(0, 5).map(log => (
              <div key={log.id} className="flex gap-4 pb-4 border-b border-slate-100 last:border-0">
                <div className="mt-1"><History size={16} className="text-slate-400" /></div>
                <div>
                  <p className="text-sm text-slate-700">
                    <span className="font-bold">{log.userName}</span> {log.action.toLowerCase().replace('_', ' ')} 
                    <span className="font-medium text-blue-600"> {log.entityName}</span>
                  </p>
                  <p className="text-[10px] text-slate-400">{format(new Date(log.timestamp), 'MMM d, h:mm a')}</p>
                </div>
              </div>
            ))}
            {state.activityLog.length === 0 && <p className="text-center text-slate-400 py-8">No activity yet</p>}
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-slate-900">Today's Schedule</h3>
            <Button variant="ghost" size="sm" onClick={() => setCurrentView('timetable')}>Full View</Button>
          </div>
          <div className="space-y-4">
            {state.batches.filter(b => b.status === 'ongoing').map(batch => (
              <div key={batch.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-blue-100 text-blue-600 rounded-lg flex items-center justify-center font-bold">
                    {batch.name.charAt(0)}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-900">{batch.name}</p>
                    <p className="text-xs text-slate-500">{batch.schedule.startTime} - {batch.schedule.endTime}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-xs font-medium text-slate-700">Room 101</p>
                  <p className="text-[10px] text-slate-400">Turing</p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );

  const renderStudents = () => {
    const filtered = state.students.filter(s => s.name.toLowerCase().includes(studentSearch.toLowerCase()) || s.enrollmentNo.toLowerCase().includes(studentSearch.toLowerCase()));

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Students</h2>
            <p className="text-sm text-slate-500">Manage student records and lifecycle</p>
          </div>
          <Button onClick={() => setModals({ ...modals, student: true })} className="gap-2"><Plus size={18} /> Add Student</Button>
        </div>

        <Card className="p-4">
          <div className="flex flex-col md:flex-row gap-4 mb-6">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input 
                type="text" 
                placeholder="Search by name, enrollment no..." 
                className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                value={studentSearch}
                onChange={(e) => setStudentSearch(e.target.value)}
              />
            </div>
            <div className="flex gap-2">
              <Button variant="secondary" className="gap-2"><Filter size={18} /> Filter</Button>
              <Button variant="secondary" className="gap-2"><Download size={18} /> Export</Button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100">
                  <th className="px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Student</th>
                  <th className="px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Enrollment</th>
                  <th className="px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Course/Batch</th>
                  <th className="px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Status</th>
                  <th className="px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {filtered.map(student => (
                  <tr key={student.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center font-bold text-xs">
                          {student.name.split(' ').map(n => n[0]).join('')}
                        </div>
                        <div>
                          <p className="text-sm font-bold text-slate-900">{student.name}</p>
                          <p className="text-xs text-slate-500">{student.phone}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4 text-sm text-slate-600 font-mono">{student.enrollmentNo}</td>
                    <td className="px-4 py-4">
                      <p className="text-sm text-slate-700">{state.courses.find(c => c.id === student.courseId)?.name}</p>
                      <p className="text-[10px] text-slate-400">{state.batches.find(b => b.id === student.batchId)?.name}</p>
                    </td>
                    <td className="px-4 py-4">
                      <span className={cn(
                        "px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider",
                        student.status === 'active' ? "bg-emerald-50 text-emerald-600" : "bg-slate-100 text-slate-500"
                      )}>
                        {student.status}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex gap-2">
                        <Button variant="ghost" size="sm" className="p-1" onClick={() => { setSelectedStudentId(student.id); setCurrentView('student-profile'); }} title="View Profile"><UserSquare2 size={16} /></Button>
                        <Button variant="ghost" size="sm" className="p-1"><Edit2 size={16} /></Button>
                        <Button variant="ghost" size="sm" className="p-1 text-red-600 hover:bg-red-50" onClick={() => dispatch({ type: 'DELETE_STUDENT', payload: student.id })}><Trash2 size={16} /></Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    );
  };

  const renderAuditLog = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Audit Log</h2>
          <p className="text-sm text-slate-500">Master activity trail of all system actions</p>
        </div>
        <Button variant="secondary" className="gap-2"><Download size={18} /> Export CSV</Button>
      </div>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Timestamp</th>
                <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">User</th>
                <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Action</th>
                <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Module</th>
                <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Entity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {state.activityLog.map(log => (
                <tr key={log.id} className="hover:bg-slate-50/50">
                  <td className="px-6 py-4 text-sm text-slate-500 whitespace-nowrap">
                    {format(new Date(log.timestamp), 'MMM d, yyyy HH:mm:ss')}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 bg-slate-200 rounded-full flex items-center justify-center text-[10px] font-bold">
                        {log.userName.charAt(0)}
                      </div>
                      <span className="text-sm font-medium text-slate-700">{log.userName}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className={cn(
                      "px-2 py-1 rounded text-[10px] font-bold uppercase",
                      log.action === 'CREATED' ? "bg-blue-50 text-blue-600" :
                      log.action === 'DELETED' ? "bg-red-50 text-red-600" :
                      "bg-slate-100 text-slate-600"
                    )}>
                      {log.action}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-600">{log.module}</td>
                  <td className="px-6 py-4 text-sm font-medium text-slate-900">{log.entityName}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {state.activityLog.length === 0 && (
            <div className="py-20 text-center">
              <History size={48} className="mx-auto text-slate-200 mb-4" />
              <p className="text-slate-400">No activity logs found</p>
            </div>
          )}
        </div>
      </Card>
    </div>
  );

  const renderTeachers = () => {
    const filtered = state.teachers.filter(t => t.name.toLowerCase().includes(teacherSearch.toLowerCase()));
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold text-slate-900">Teachers</h2>
          <Button className="gap-2"><Plus size={18} /> Add Teacher</Button>
        </div>
        <Card className="p-4">
          <div className="mb-6"><Input placeholder="Search teachers..." value={teacherSearch} onChange={e => setTeacherSearch(e.target.value)} /></div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead><tr className="border-b border-slate-100"><th className="px-4 py-3 text-xs font-semibold text-slate-500 uppercase">Teacher</th><th className="px-4 py-3 text-xs font-semibold text-slate-500 uppercase">Specialization</th><th className="px-4 py-3 text-xs font-semibold text-slate-500 uppercase">Status</th><th className="px-4 py-3 text-xs font-semibold text-slate-500 uppercase">Salary</th></tr></thead>
              <tbody className="divide-y divide-slate-50">
                {filtered.map(t => (
                  <tr key={t.id} className="hover:bg-slate-50/50">
                    <td className="px-4 py-4 font-bold text-sm">{t.name}</td>
                    <td className="px-4 py-4 text-sm text-slate-600">{t.specialization}</td>
                    <td className="px-4 py-4"><span className="px-2 py-1 bg-emerald-50 text-emerald-600 rounded-full text-[10px] font-bold uppercase">{t.status}</span></td>
                    <td className="px-4 py-4 text-sm font-medium">₨ {t.salary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    );
  };

  const renderBatches = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-slate-900">Courses & Batches</h2>
        <div className="flex gap-2"><Button variant="secondary">Add Course</Button><Button>Add Batch</Button></div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {state.batches.map(batch => (
          <Card key={batch.id} className="p-6">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="font-bold text-slate-900">{batch.name}</h3>
                <p className="text-xs text-slate-500">{state.courses.find(c => c.id === batch.courseId)?.name}</p>
              </div>
              <span className="px-2 py-1 bg-blue-50 text-blue-600 rounded text-[10px] font-bold uppercase">{batch.status}</span>
            </div>
            <div className="space-y-2 mb-6">
              <div className="flex items-center gap-2 text-xs text-slate-600"><Calendar size={14} /> {batch.schedule.days.join(', ')}</div>
              <div className="flex items-center gap-2 text-xs text-slate-600"><Clock size={14} /> {batch.schedule.startTime} - {batch.schedule.endTime}</div>
              <div className="flex items-center gap-2 text-xs text-slate-600"><UserSquare2 size={14} /> {state.teachers.find(t => t.id === batch.teacherId)?.name}</div>
            </div>
            <Button variant="secondary" className="w-full text-xs">View Batch Details</Button>
          </Card>
        ))}
      </div>
    </div>
  );

  const renderFees = () => {
    const feeNavItems = [
      { id: 'fees-dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { id: 'fees-transactions', label: 'All Transactions', icon: CreditCard },
      { id: 'fees-collect', label: 'Collect Fee', icon: Plus, primary: true },
      { id: 'fees-ledger', label: 'Student Ledger', icon: UserSquare2 },
      { id: 'fees-defaulters', label: 'Defaulters List', icon: AlertCircle },
      { id: 'fees-report', label: 'Monthly Report', icon: TrendingUp },
      { id: 'fees-audit', label: 'Audit Log', icon: History },
      { id: 'fees-settings', label: 'Fee Structure', icon: Settings },
    ];

    return (
      <div className="space-y-6">
        <div className="flex flex-col lg:flex-row gap-6">
          {/* Sub-navigation Sidebar */}
          <Card className="lg:w-64 h-fit p-2 space-y-1">
            {feeNavItems.map(item => (
              <button
                key={item.id}
                onClick={() => setFeeSubView(item.id)}
                className={cn(
                  "w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-all",
                  feeSubView === item.id 
                    ? "bg-blue-50 text-blue-600 shadow-sm" 
                    : item.primary 
                      ? "bg-blue-600 text-white hover:bg-blue-700 shadow-md"
                      : "text-slate-500 hover:text-slate-700 hover:bg-slate-50"
                )}
              >
                <item.icon size={16} />
                {item.label}
              </button>
            ))}
          </Card>

          {/* Sub-view Content */}
          <div className="flex-1 min-w-0">
            {renderFeeSubView()}
          </div>
        </div>
      </div>
    );
  };

  const renderFeesDashboard = () => {
    const totalCollected = state.feeTransactions.filter(f => f.status === 'paid').reduce((acc, f) => acc + f.amountPaid, 0);
    const totalPending = state.feeTransactions.filter(f => f.status === 'pending' || f.status === 'partial').reduce((acc, f) => acc + f.balance, 0);
    const overdueAmount = state.feeTransactions.filter(f => f.status === 'overdue').reduce((acc, f) => acc + f.balance, 0);
    const todayCollected = state.feeTransactions.filter(f => f.paidDate && isSameDay(parseISO(f.paidDate), new Date())).reduce((acc, f) => acc + f.amountPaid, 0);

    return (
      <div className="space-y-6 animate-in fade-in duration-500">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="p-4 border-l-4 border-emerald-500">
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Total Collected</p>
            <h3 className="text-2xl font-black text-slate-900">₨ {totalCollected.toLocaleString()}</h3>
            <p className="text-[10px] text-emerald-600 font-medium mt-1 flex items-center gap-1"><TrendingUp size={10} /> This Month ↑12%</p>
          </Card>
          <Card className="p-4 border-l-4 border-blue-500">
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Total Pending</p>
            <h3 className="text-2xl font-black text-slate-900">₨ {totalPending.toLocaleString()}</h3>
            <p className="text-[10px] text-blue-600 font-medium mt-1">{state.feeTransactions.filter(f => f.status === 'pending').length} students</p>
          </Card>
          <Card className="p-4 border-l-4 border-red-500">
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Overdue Amount</p>
            <h3 className="text-2xl font-black text-slate-900">₨ {overdueAmount.toLocaleString()}</h3>
            <p className="text-[10px] text-red-600 font-medium mt-1">{state.feeTransactions.filter(f => f.status === 'overdue').length} students</p>
          </Card>
          <Card className="p-4 border-l-4 border-indigo-500">
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Today Collected</p>
            <h3 className="text-2xl font-black text-slate-900">₨ {todayCollected.toLocaleString()}</h3>
            <p className="text-[10px] text-indigo-600 font-medium mt-1">{state.feeTransactions.filter(f => f.paidDate && isSameDay(parseISO(f.paidDate), new Date())).length} receipts</p>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="p-6">
            <h3 className="font-bold text-slate-900 mb-6">Daily Collection (₨)</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={[
                  { day: '01', amount: 12000 }, { day: '05', amount: 45000 }, { day: '10', amount: 32000 },
                  { day: '15', amount: 15000 }, { day: '20', amount: 28000 }, { day: '25', amount: 10000 },
                ]}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{fontSize: 10}} />
                  <YAxis axisLine={false} tickLine={false} tick={{fontSize: 10}} />
                  <Tooltip />
                  <Bar dataKey="amount" fill="#10b981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
          <Card className="p-6">
            <h3 className="font-bold text-slate-900 mb-6">Fee Status Distribution</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie 
                    data={[
                      { name: 'Paid', value: state.feeTransactions.filter(f => f.status === 'paid').length },
                      { name: 'Pending', value: state.feeTransactions.filter(f => f.status === 'pending').length },
                      { name: 'Overdue', value: state.feeTransactions.filter(f => f.status === 'overdue').length },
                    ]} 
                    innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value"
                  >
                    <Cell fill="#10b981" />
                    <Cell fill="#3b82f6" />
                    <Cell fill="#ef4444" />
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-2 p-0 overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-bold text-slate-900">Recent Transactions</h3>
              <Button variant="ghost" size="sm" onClick={() => setFeeSubView('fees-transactions')}>View All</Button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-4 py-2 text-[10px] font-bold text-slate-500 uppercase">Receipt</th>
                    <th className="px-4 py-2 text-[10px] font-bold text-slate-500 uppercase">Student</th>
                    <th className="px-4 py-2 text-[10px] font-bold text-slate-500 uppercase">Amount</th>
                    <th className="px-4 py-2 text-[10px] font-bold text-slate-500 uppercase">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {state.feeTransactions.slice(0, 5).map(f => (
                    <tr key={f.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-3 text-xs font-mono text-blue-600">{f.receiptNo}</td>
                      <td className="px-4 py-3 text-xs font-medium">{f.studentName}</td>
                      <td className="px-4 py-3 text-xs font-bold">₨ {f.amountPaid.toLocaleString()}</td>
                      <td className="px-4 py-3">
                        <span className={cn(
                          "px-2 py-0.5 rounded text-[9px] font-bold uppercase",
                          f.status === 'paid' ? "bg-emerald-50 text-emerald-600" : "bg-amber-50 text-amber-600"
                        )}>{f.status}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
          <Card className="p-6">
            <h3 className="font-bold text-slate-900 mb-4 flex items-center gap-2 text-red-600"><AlertCircle size={16} /> Overdue Alerts</h3>
            <div className="space-y-4">
              {state.feeTransactions.filter(f => f.status === 'overdue').slice(0, 5).map(f => (
                <div key={f.id} className="flex items-center justify-between p-2 bg-red-50 rounded-lg border border-red-100">
                  <div>
                    <p className="text-xs font-bold text-slate-900">{f.studentName}</p>
                    <p className="text-[10px] text-red-600">₨ {f.balance.toLocaleString()} • 12 days</p>
                  </div>
                  <Button size="sm" variant="ghost" className="h-7 w-7 p-0"><ChevronRight size={14} /></Button>
                </div>
              ))}
              {state.feeTransactions.filter(f => f.status === 'overdue').length === 0 && (
                <p className="text-center text-slate-400 text-xs py-8">No overdue fees!</p>
              )}
            </div>
          </Card>
        </div>
      </div>
    );
  };

  const renderFeesTransactions = () => {
    return (
      <div className="space-y-6 animate-in fade-in duration-500">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">All Transactions</h2>
            <p className="text-sm text-slate-500">View and manage all fee records</p>
          </div>
          <div className="flex gap-2">
            <Button variant="secondary" className="gap-2"><Filter size={16} /> Filters</Button>
            <Button variant="secondary" className="gap-2"><Download size={16} /> Export</Button>
          </div>
        </div>

        <Card className="p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="px-4 py-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider">Receipt</th>
                  <th className="px-4 py-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider">Student</th>
                  <th className="px-4 py-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider">Type</th>
                  <th className="px-4 py-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider">Month</th>
                  <th className="px-4 py-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider">Due Date</th>
                  <th className="px-4 py-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider">Final</th>
                  <th className="px-4 py-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider">Paid</th>
                  <th className="px-4 py-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider">Status</th>
                  <th className="px-4 py-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {state.feeTransactions.map(f => (
                  <tr key={f.id} className={cn(
                    "hover:bg-slate-50 transition-colors",
                    f.status === 'overdue' && "bg-red-50/30",
                    f.status === 'partial' && "bg-amber-50/30"
                  )}>
                    <td className="px-4 py-4 text-xs font-mono text-blue-600 font-bold">{f.receiptNo}</td>
                    <td className="px-4 py-4">
                      <p className="text-xs font-bold text-slate-900">{f.studentName}</p>
                      <p className="text-[10px] text-slate-500">{f.courseName}</p>
                    </td>
                    <td className="px-4 py-4 text-[10px] uppercase font-medium text-slate-600">{f.feeType}</td>
                    <td className="px-4 py-4 text-xs text-slate-600">{f.month}</td>
                    <td className="px-4 py-4 text-xs text-slate-500">{f.dueDate}</td>
                    <td className="px-4 py-4 text-xs font-bold">₨ {f.finalAmount.toLocaleString()}</td>
                    <td className="px-4 py-4 text-xs font-bold text-emerald-600">₨ {f.amountPaid.toLocaleString()}</td>
                    <td className="px-4 py-4">
                      <span className={cn(
                        "px-2 py-0.5 rounded text-[9px] font-bold uppercase",
                        f.status === 'paid' ? "bg-emerald-50 text-emerald-600" : 
                        f.status === 'overdue' ? "bg-red-50 text-red-600" : "bg-amber-50 text-amber-600"
                      )}>{f.status}</span>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex gap-1">
                        <Button variant="ghost" size="sm" className="p-1"><Printer size={14} /></Button>
                        <Button variant="ghost" size="sm" className="p-1"><Edit2 size={14} /></Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    );
  };

  const renderFeesCollect = () => {
    const selectedStudent = state.students.find(s => s.id === collectFeeStudentId);
    const selectedCourse = state.courses.find(c => c.id === selectedStudent?.courseId);
    const feeStructure = state.feeStructures.find(fs => fs.courseId === selectedStudent?.courseId);

    const getBaseAmount = () => {
      if (!feeStructure) return 0;
      switch (feeType) {
        case 'registration': return feeStructure.registrationFee;
        case 'tuition': return feeStructure.monthlyFee;
        case 'exam': return feeStructure.examFee;
        case 'material': return feeStructure.materialFee;
        default: return 0;
      }
    };

    const baseAmount = getBaseAmount();
    const discountPercent = feeStructure?.discountSlabs.find(d => d.label === discountLabel)?.percent || 0;
    const discountAmount = (baseAmount * discountPercent) / 100;
    const finalAmount = baseAmount - discountAmount;

    const handleCollect = () => {
      if (!selectedStudent || !amountPaid) return;
      
      const paid = parseFloat(amountPaid);
      const balance = finalAmount - paid;
      
      const newTransaction: FeeTransaction = {
        id: Math.random().toString(36).substr(2, 9),
        receiptNo: `REC-${Math.floor(100000 + Math.random() * 900000)}`,
        studentId: selectedStudent.id,
        studentName: selectedStudent.name,
        fatherName: selectedStudent.fatherName,
        courseId: selectedStudent.courseId,
        courseName: selectedCourse?.name || 'Unknown',
        batchId: selectedStudent.batchId,
        batchName: state.batches.find(b => b.id === selectedStudent.batchId)?.name || 'Unknown',
        feeType,
        month,
        dueDate: format(new Date(), 'yyyy-MM-dd'),
        paidDate: format(new Date(), 'yyyy-MM-dd'),
        originalAmount: baseAmount,
        discountType: discountLabel || 'None',
        discountPercent,
        discountAmount,
        lateFeeAmount: 0,
        finalAmount,
        amountPaid: paid,
        balance,
        status: balance <= 0 ? 'paid' : 'partial',
        paymentMethod,
        collectedBy: state.currentUser?.name || 'Admin',
        notes: '',
        isDeleted: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        editHistory: []
      };

      dispatch({ type: 'ADD_FEE_TRANSACTION', payload: newTransaction });
      showToast('Fee collected successfully', 'success');
      setFeeSubView('fees-transactions');
    };

    return (
      <div className="max-w-4xl mx-auto space-y-6 animate-in slide-in-from-bottom-4 duration-500">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold text-slate-900">Collect Fee</h2>
          <Button variant="ghost" onClick={() => setFeeSubView('fees-dashboard')}>Cancel</Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2 space-y-6">
            <Card className="p-6 space-y-4">
              <h3 className="font-bold text-slate-900 flex items-center gap-2"><User size={18} /> Student Selection</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Select Student</label>
                  <Select value={collectFeeStudentId} onChange={(e) => setCollectFeeStudentId(e.target.value)}>
                    <option value="">Choose a student...</option>
                    {state.students.map(s => (
                      <option key={s.id} value={s.id}>{s.name} ({state.courses.find(c => c.id === s.courseId)?.name})</option>
                    ))}
                  </Select>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Fee Type</label>
                  <Select value={feeType} onChange={(e) => setFeeType(e.target.value as FeeType)}>
                    <option value="tuition">Monthly Tuition</option>
                    <option value="registration">Registration Fee</option>
                    <option value="exam">Exam Fee</option>
                    <option value="material">Material Fee</option>
                  </Select>
                </div>
              </div>
            </Card>

            <Card className="p-6 space-y-4">
              <h3 className="font-bold text-slate-900 flex items-center gap-2"><CreditCard size={18} /> Payment Details</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Amount Paid (₨)</label>
                  <Input 
                    type="number" 
                    placeholder="Enter amount..." 
                    value={amountPaid} 
                    onChange={(e) => setAmountPaid(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Payment Method</label>
                  <Select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}>
                    <option value="cash">Cash</option>
                    <option value="bank_transfer">Bank Transfer</option>
                    <option value="jazz_cash">JazzCash</option>
                    <option value="easypaisa">EasyPaisa</option>
                  </Select>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Select Discount (Optional)</label>
                  <Select value={discountLabel} onChange={(e) => setDiscountLabel(e.target.value)}>
                    <option value="">No Discount</option>
                    {feeStructure?.discountSlabs?.map(d => (
                      <option key={d.label} value={d.label}>{d.label} ({d.percent}%)</option>
                    ))}
                  </Select>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Fee Month</label>
                  <Input type="text" value={month} onChange={(e) => setMonth(e.target.value)} />
                </div>
              </div>
            </Card>
          </div>

          <div className="space-y-6">
            <Card className="p-6 bg-slate-900 text-white">
              <h3 className="font-bold mb-4 border-b border-white/10 pb-2">Summary</h3>
              <div className="space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-400">Base Amount</span>
                  <span>₨ {baseAmount.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-400">Discount ({discountPercent}%)</span>
                  <span className="text-emerald-400">- ₨ {discountAmount.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-400">Late Fee</span>
                  <span>₨ 0</span>
                </div>
                <div className="pt-3 border-t border-white/10 flex justify-between font-bold text-lg">
                  <span>Total Due</span>
                  <span>₨ {finalAmount.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-sm text-emerald-400 font-bold">
                  <span>Paying Now</span>
                  <span>₨ {parseFloat(amountPaid || '0').toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-sm text-amber-400">
                  <span>Remaining</span>
                  <span>₨ {(finalAmount - parseFloat(amountPaid || '0')).toLocaleString()}</span>
                </div>
              </div>
              <Button 
                className="w-full mt-6 bg-emerald-500 hover:bg-emerald-600 text-white border-none"
                onClick={handleCollect}
                disabled={!selectedStudent || !amountPaid}
              >
                Confirm Payment
              </Button>
            </Card>

            <Card className="p-4 bg-blue-50 border-blue-100">
              <div className="flex gap-3">
                <Info className="text-blue-600 shrink-0" size={18} />
                <p className="text-[10px] text-blue-800 leading-relaxed">
                  Receipt will be generated automatically. You can print it from the transactions list after confirmation.
                </p>
              </div>
            </Card>
          </div>
        </div>
      </div>
    );
  };

  const renderFeesLedger = () => {
    const filteredStudents = state.students.filter(s => 
      s.name.toLowerCase().includes(feeLedgerSearch.toLowerCase()) || 
      s.enrollmentNo.toLowerCase().includes(feeLedgerSearch.toLowerCase())
    );

    return (
      <div className="space-y-6 animate-in fade-in duration-500">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Student Ledger</h2>
            <p className="text-sm text-slate-500">Search and view individual student payment history</p>
          </div>
          <div className="w-64">
            <Input 
              placeholder="Search student..." 
              value={feeLedgerSearch} 
              onChange={(e) => setFeeLedgerSearch(e.target.value)}
              className="bg-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredStudents.map(s => {
            const studentTransactions = state.feeTransactions.filter(f => f.studentId === s.id);
            const totalPaid = studentTransactions.reduce((acc, f) => acc + f.amountPaid, 0);
            const totalBalance = studentTransactions.reduce((acc, f) => acc + f.balance, 0);
            const courseName = state.courses.find(c => c.id === s.courseId)?.name;

            return (
              <Card key={s.id} className="p-4 hover:shadow-md transition-shadow cursor-pointer" onClick={() => {
                setSelectedStudentId(s.id);
                setCurrentView('student-profile');
                setProfileTab('ledger');
              }}>
                <div className="flex items-center gap-3 mb-4">
                  <div className="h-10 w-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 font-bold">
                    {s.name.charAt(0)}
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">{s.name}</h4>
                    <p className="text-[10px] text-slate-500">{s.enrollmentNo} • {courseName}</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="p-2 bg-emerald-50 rounded">
                    <p className="text-[9px] font-bold text-emerald-600 uppercase">Total Paid</p>
                    <p className="text-sm font-black text-emerald-700">₨ {totalPaid.toLocaleString()}</p>
                  </div>
                  <div className="p-2 bg-amber-50 rounded">
                    <p className="text-[9px] font-bold text-amber-600 uppercase">Balance</p>
                    <p className="text-sm font-black text-amber-700">₨ {totalBalance.toLocaleString()}</p>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    );
  };

  const renderFeesDefaulters = () => {
    const defaulters = state.feeTransactions.filter(f => f.status === 'overdue');

    return (
      <div className="space-y-6 animate-in fade-in duration-500">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Defaulters List</h2>
            <p className="text-sm text-slate-500">Students with overdue payments</p>
          </div>
          <Button variant="secondary" className="gap-2 text-red-600 border-red-200 hover:bg-red-50">
            <Send size={16} /> Send Reminders to All
          </Button>
        </div>

        <Card className="p-0 overflow-hidden border-red-100">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-red-50">
                <tr>
                  <th className="px-4 py-3 text-[10px] font-bold text-red-600 uppercase">Student</th>
                  <th className="px-4 py-3 text-[10px] font-bold text-red-600 uppercase">Course</th>
                  <th className="px-4 py-3 text-[10px] font-bold text-red-600 uppercase">Fee Month</th>
                  <th className="px-4 py-3 text-[10px] font-bold text-red-600 uppercase">Due Date</th>
                  <th className="px-4 py-3 text-[10px] font-bold text-red-600 uppercase">Overdue Amount</th>
                  <th className="px-4 py-3 text-[10px] font-bold text-red-600 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-red-50">
                {defaulters.map(f => (
                  <tr key={f.id} className="hover:bg-red-50/50 transition-colors">
                    <td className="px-4 py-4 text-xs font-bold text-slate-900">{f.studentName}</td>
                    <td className="px-4 py-4 text-xs text-slate-600">{f.courseName}</td>
                    <td className="px-4 py-4 text-xs text-slate-600">{f.month}</td>
                    <td className="px-4 py-4 text-xs text-red-600 font-medium">{f.dueDate}</td>
                    <td className="px-4 py-4 text-xs font-black text-red-700">₨ {f.balance.toLocaleString()}</td>
                    <td className="px-4 py-4">
                      <div className="flex gap-2">
                        <Button size="sm" variant="secondary" className="h-8 text-[10px] px-2">Remind</Button>
                        <Button size="sm" variant="primary" className="h-8 text-[10px] px-2" onClick={() => setFeeSubView('fees-collect')}>Collect</Button>
                      </div>
                    </td>
                  </tr>
                ))}
                {defaulters.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-12 text-center text-slate-400 text-sm italic">
                      No defaulters found. Great job!
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    );
  };

  const renderFeesReport = () => {
    const last6Months = Array.from({ length: 6 }, (_, i) => {
      const d = subMonths(new Date(), i);
      return format(d, 'MMM yyyy');
    }).reverse();

    const monthlyData = last6Months.map(m => {
      const monthTransactions = state.feeTransactions.filter(f => f.month === m);
      return {
        month: m.split(' ')[0],
        collected: monthTransactions.filter(f => f.status === 'paid').reduce((acc, f) => acc + f.amountPaid, 0),
        pending: monthTransactions.filter(f => f.status === 'pending' || f.status === 'partial').reduce((acc, f) => acc + f.balance, 0),
      };
    });

    const typeData = [
      { type: 'Tuition', amount: state.feeTransactions.filter(f => f.feeType === 'tuition').reduce((acc, f) => acc + f.amountPaid, 0) },
      { type: 'Registration', amount: state.feeTransactions.filter(f => f.feeType === 'registration').reduce((acc, f) => acc + f.amountPaid, 0) },
      { type: 'Exam', amount: state.feeTransactions.filter(f => f.feeType === 'exam').reduce((acc, f) => acc + f.amountPaid, 0) },
      { type: 'Material', amount: state.feeTransactions.filter(f => f.feeType === 'material').reduce((acc, f) => acc + f.amountPaid, 0) },
    ];

    return (
      <div className="space-y-6 animate-in fade-in duration-500">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Fee Reports</h2>
            <p className="text-sm text-slate-500">Financial analysis and collection reports</p>
          </div>
          <Button variant="secondary" className="gap-2"><Download size={16} /> Download PDF Report</Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="p-6">
            <h3 className="font-bold text-slate-900 mb-6 text-sm uppercase tracking-wider">Collection vs Pending (Last 6 Months)</h3>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthlyData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="month" axisLine={false} tickLine={false} />
                  <YAxis axisLine={false} tickLine={false} />
                  <Tooltip />
                  <Area type="monotone" dataKey="collected" stackId="1" stroke="#10b981" fill="#10b981" fillOpacity={0.1} />
                  <Area type="monotone" dataKey="pending" stackId="1" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.1} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card className="p-6">
            <h3 className="font-bold text-slate-900 mb-6 text-sm uppercase tracking-wider">Collection by Fee Type (All Time)</h3>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={typeData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                  <XAxis type="number" hide />
                  <YAxis dataKey="type" type="category" axisLine={false} tickLine={false} width={100} />
                  <Tooltip />
                  <Bar dataKey="amount" fill="#6366f1" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
      </div>
    );
  };

  const renderFeesAudit = () => {
    const feeLogs = state.activityLog.filter(log => 
      log.action.includes('FEE') || log.action.includes('TRANSACTION')
    );

    return (
      <div className="space-y-6 animate-in fade-in duration-500">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Fee Audit Log</h2>
          <p className="text-sm text-slate-500">Track all changes and actions in the fees module</p>
        </div>

        <Card className="p-0 overflow-hidden">
          <div className="divide-y divide-slate-100">
            {feeLogs.map(log => (
              <div key={log.id} className="p-4 flex items-start gap-4 hover:bg-slate-50 transition-colors">
                <div className="p-2 bg-slate-100 rounded text-slate-500"><History size={16} /></div>
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-1">
                    <p className="text-xs font-bold text-slate-900">{log.action}</p>
                    <p className="text-[10px] text-slate-400">{format(parseISO(log.timestamp), 'MMM dd, yyyy HH:mm')}</p>
                  </div>
                  <p className="text-xs text-slate-600">
                    {log.action.replace('_', ' ')} for <span className="font-bold">{log.entityName}</span>
                  </p>
                  <p className="text-[10px] text-slate-400 mt-1 font-medium">By: {log.userName} • {log.module}</p>
                </div>
              </div>
            ))}
            {feeLogs.length === 0 && (
              <div className="p-12 text-center text-slate-400 text-sm italic">No audit logs found for fees.</div>
            )}
          </div>
        </Card>
      </div>
    );
  };

  const renderFeesSettings = () => {
    return (
      <div className="space-y-6 animate-in fade-in duration-500">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Fee Structure Settings</h2>
            <p className="text-sm text-slate-500">Configure course fees and discount slabs</p>
          </div>
          <Button className="gap-2"><Plus size={16} /> Add New Structure</Button>
        </div>

        <div className="grid grid-cols-1 gap-6">
          {state.feeStructures.map(fs => (
            <Card key={fs.id} className="p-6">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl"><Settings size={20} /></div>
                  <div>
                    <h3 className="font-bold text-slate-900 text-lg">{fs.courseName}</h3>
                    <p className="text-xs text-slate-500">Late Fee: ₨ {fs.lateFeePerDay}/day after {fs.lateFeeGraceDays} days grace</p>
                  </div>
                </div>
                <Button variant="secondary" size="sm" className="gap-2"><Edit2 size={14} /> Edit Structure</Button>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                  <p className="text-[10px] font-bold text-slate-500 uppercase mb-1">Monthly Fee</p>
                  <p className="text-lg font-black text-slate-900">₨ {fs.monthlyFee.toLocaleString()}</p>
                </div>
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                  <p className="text-[10px] font-bold text-slate-500 uppercase mb-1">Registration</p>
                  <p className="text-lg font-black text-slate-900">₨ {fs.registrationFee.toLocaleString()}</p>
                </div>
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                  <p className="text-[10px] font-bold text-slate-500 uppercase mb-1">Exam Fee</p>
                  <p className="text-lg font-black text-slate-900">₨ {fs.examFee.toLocaleString()}</p>
                </div>
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                  <p className="text-[10px] font-bold text-slate-500 uppercase mb-1">Material Fee</p>
                  <p className="text-lg font-black text-slate-900">₨ {fs.materialFee.toLocaleString()}</p>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-bold text-slate-900 mb-3 uppercase tracking-wider">Discount Slabs</h4>
                <div className="flex flex-wrap gap-2">
                  {fs.discountSlabs.map(d => (
                    <div key={d.label} className="px-3 py-1.5 bg-emerald-50 text-emerald-700 rounded-full text-xs font-bold border border-emerald-100 flex items-center gap-2">
                      {d.label}: {d.percent}%
                    </div>
                  ))}
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>
    );
  };

  const renderFeeSubView = () => {
    switch (feeSubView) {
      case 'fees-dashboard': return renderFeesDashboard();
      case 'fees-transactions': return renderFeesTransactions();
      case 'fees-collect': return renderFeesCollect();
      case 'fees-ledger': return renderFeesLedger();
      case 'fees-defaulters': return renderFeesDefaulters();
      case 'fees-report': return renderFeesReport();
      case 'fees-audit': return renderFeesAudit();
      case 'fees-settings': return renderFeesSettings();
      default: return null;
    }
  };

  const renderSessions = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-slate-900">Sessions</h2>
        <Button className="gap-2"><Plus size={18} /> Mark New Session</Button>
      </div>
      <div className="grid grid-cols-1 gap-4">
        {state.sessions.map(session => (
          <Card key={session.id} className="p-4 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-slate-100 rounded-lg"><Clock size={20} className="text-slate-500" /></div>
              <div>
                <h4 className="font-bold text-slate-900">{session.topic}</h4>
                <p className="text-xs text-slate-500">{state.batches.find(b => b.id === session.batchId)?.name} • {session.date}</p>
              </div>
            </div>
            <div className="flex items-center gap-6">
              <div className="text-right">
                <p className="text-xs font-bold text-emerald-600">{session.attendance.filter(a => a.status === 'present').length} Present</p>
                <p className="text-[10px] text-slate-400">{session.attendance.length} Total</p>
              </div>
              <Button variant="ghost" size="sm"><ChevronRight size={18} /></Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );

  const renderExams = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-slate-900">Exams & Results</h2>
        <Button className="gap-2"><Plus size={18} /> New Exam</Button>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-6">
          <h3 className="font-bold mb-4">Recent Exams</h3>
          <div className="space-y-4">
            {state.exams.map(exam => (
              <div key={exam.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                <div>
                  <p className="text-sm font-bold">{exam.name}</p>
                  <p className="text-xs text-slate-500">{state.batches.find(b => b.id === exam.batchId)?.name} • {exam.date}</p>
                </div>
                <Button size="sm" variant="secondary">Enter Results</Button>
              </div>
            ))}
          </div>
        </Card>
        <Card className="p-6">
          <h3 className="font-bold mb-4">Top Performers</h3>
          <div className="space-y-4">
            {state.results.sort((a, b) => b.marksObtained - a.marksObtained).slice(0, 5).map(res => (
              <div key={res.id} className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center text-xs font-bold">{state.students.find(s => s.id === res.studentId)?.name.charAt(0)}</div>
                  <p className="text-sm font-medium">{state.students.find(s => s.id === res.studentId)?.name}</p>
                </div>
                <span className="text-sm font-bold text-blue-600">{res.marksObtained}%</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );

  const renderTimetable = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-slate-900">Weekly Timetable</h2>
        <Button variant="secondary" className="gap-2"><Printer size={18} /> Print</Button>
      </div>
      <Card className="overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr className="bg-slate-50">
              <th className="p-4 border border-slate-200 text-xs font-bold">Time</th>
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => <th key={day} className="p-4 border border-slate-200 text-xs font-bold">{day}</th>)}
            </tr>
          </thead>
          <tbody>
            {['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00'].map(time => (
              <tr key={time}>
                <td className="p-4 border border-slate-200 text-xs font-medium text-slate-500">{time}</td>
                {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => {
                  const batch = state.batches.find(b => b.schedule.days.includes(day) && b.schedule.startTime === time);
                  return (
                    <td key={day} className="p-2 border border-slate-200 min-w-[120px]">
                      {batch && (
                        <div className="p-2 bg-blue-50 border-l-4 border-blue-500 rounded text-[10px]">
                          <p className="font-bold text-blue-700">{batch.name}</p>
                          <p className="text-blue-600/70">Room 101</p>
                        </div>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );

  const renderSettings = () => (
    <div className="max-w-2xl space-y-6">
      <h2 className="text-2xl font-bold text-slate-900">Settings</h2>
      <Card className="p-6 space-y-6">
        <div>
          <h3 className="font-bold mb-4">Academy Profile</h3>
          <div className="grid grid-cols-2 gap-4">
            <Input label="Academy Name" defaultValue={state.academy.name} />
            <Input label="Email" defaultValue={state.academy.email} />
            <Input label="Phone" defaultValue={state.academy.phone} />
            <Input label="Established Year" defaultValue={state.academy.estYear} />
          </div>
        </div>
        <div className="pt-6 border-t border-slate-100">
          <h3 className="font-bold mb-4">Data Management</h3>
          <div className="flex gap-4">
            <Button variant="secondary" className="gap-2"><Download size={18} /> Export Data (JSON)</Button>
            <Button variant="danger" className="gap-2"><Trash2 size={18} /> Reset All Data</Button>
          </div>
        </div>
        <div className="flex justify-end pt-6">
          <Button className="gap-2"><Save size={18} /> Save Changes</Button>
        </div>
      </Card>
    </div>
  );

  const renderAnnouncements = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-slate-900">Announcements</h2>
        <Button className="gap-2"><Megaphone size={18} /> Post Announcement</Button>
      </div>
      <div className="grid grid-cols-1 gap-4">
        {[
          { id: '1', title: 'Spring Break Holidays', date: '2023-03-10', content: 'Academy will remain closed from March 15 to March 20.', type: 'General' },
          { id: '2', title: 'New Course Launch', date: '2023-03-08', content: 'We are launching a new Python Data Science course next month.', type: 'Update' },
        ].map(ann => (
          <Card key={ann.id} className="p-6">
            <div className="flex items-center justify-between mb-2">
              <span className="px-2 py-0.5 bg-blue-50 text-blue-600 rounded text-[10px] font-bold uppercase">{ann.type}</span>
              <span className="text-xs text-slate-400">{ann.date}</span>
            </div>
            <h3 className="font-bold text-slate-900 mb-2">{ann.title}</h3>
            <p className="text-sm text-slate-600">{ann.content}</p>
          </Card>
        ))}
      </div>
    </div>
  );

  const renderReports = () => (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-slate-900">Reports & Analytics</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {[
          { title: 'Student Progress', desc: 'Detailed attendance and result analysis per student', icon: Users },
          { title: 'Revenue Report', desc: 'Monthly collection vs pending breakdown', icon: DollarSign },
          { title: 'Batch Performance', desc: 'Average marks and attendance per batch', icon: BookOpen },
          { title: 'Teacher Workload', desc: 'Assigned classes and hours per teacher', icon: UserSquare2 },
          { title: 'Enrollment Trends', desc: 'Course-wise registration growth analysis', icon: TrendingUp },
        ].map(report => (
          <Card key={report.title} className="p-6 hover:border-blue-500 transition-colors cursor-pointer group">
            <div className="p-3 bg-slate-50 text-slate-500 rounded-lg w-fit mb-4 group-hover:bg-blue-50 group-hover:text-blue-600 transition-colors">
              <report.icon size={24} />
            </div>
            <h3 className="font-bold text-slate-900 mb-2">{report.title}</h3>
            <p className="text-xs text-slate-500 leading-relaxed">{report.desc}</p>
            <div className="mt-4 flex items-center gap-2 text-xs font-bold text-blue-600">
              Generate Report <ChevronRight size={14} />
            </div>
          </Card>
        ))}
      </div>
    </div>
  );

  const renderAttendance = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-slate-900">Attendance Report</h2>
        <Select options={state.batches.map(b => ({ label: b.name, value: b.id }))} className="w-48" />
      </div>
      <Card className="p-4">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100">
                <th className="px-4 py-3 text-xs font-semibold text-slate-500 uppercase">Student</th>
                {state.sessions.filter(s => s.batchId === 'b1').map(s => (
                  <th key={s.id} className="px-2 py-3 text-[10px] font-semibold text-slate-500 uppercase text-center min-w-[40px]">{format(new Date(s.date), 'dd/MM')}</th>
                ))}
                <th className="px-4 py-3 text-xs font-semibold text-slate-500 uppercase text-right">%</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {state.students.filter(s => s.batchId === 'b1').map(student => {
                const studentSessions = state.sessions.filter(sess => sess.batchId === 'b1');
                const presentCount = studentSessions.filter(sess => sess.attendance.find(a => a.studentId === student.id)?.status === 'present').length;
                const percentage = studentSessions.length > 0 ? Math.round((presentCount / studentSessions.length) * 100) : 0;
                
                return (
                  <tr key={student.id} className="hover:bg-slate-50/50">
                    <td className="px-4 py-4 text-sm font-medium">{student.name}</td>
                    {studentSessions.map(sess => {
                      const status = sess.attendance.find(a => a.studentId === student.id)?.status;
                      return (
                        <td key={sess.id} className="px-2 py-4 text-center">
                          <div className={cn(
                            "w-6 h-6 rounded-full mx-auto flex items-center justify-center text-[10px] font-bold",
                            status === 'present' ? "bg-emerald-100 text-emerald-600" : "bg-red-100 text-red-600"
                          )}>
                            {status === 'present' ? 'P' : 'A'}
                          </div>
                        </td>
                      );
                    })}
                    <td className="px-4 py-4 text-sm font-bold text-right">{percentage}%</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );

  const renderStudentProfile = () => {
    const student = state.students.find(s => s.id === selectedStudentId);
    if (!student) return null;

    const studentFees = state.feeTransactions
      .filter(f => f.studentId === student.id)
      .filter(f => f.month.toLowerCase().includes(ledgerSearch.toLowerCase()) || (f.receiptNo && f.receiptNo.toLowerCase().includes(ledgerSearch.toLowerCase())))
      .sort((a, b) => new Date(b.dueDate).getTime() - new Date(a.dueDate).getTime());

    const totalPaid = studentFees.filter(f => f.status === 'paid').reduce((acc, f) => acc + f.amountPaid, 0);
    const totalPending = studentFees.filter(f => f.status === 'pending' || f.status === 'overdue').reduce((acc, f) => acc + f.balance, 0);

    return (
      <div className="space-y-6 animate-in fade-in duration-500">
        {/* Header & Back Button */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="sm" onClick={() => setCurrentView('students')} className="p-2">
              <ArrowLeft size={20} />
            </Button>
            <div>
              <h2 className="text-2xl font-bold text-slate-900">{student.name}</h2>
              <p className="text-sm text-slate-500">Student Profile & Academic Records</p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="secondary" className="gap-2"><Edit2 size={16} /> Edit Profile</Button>
            <Button className="gap-2"><Plus size={16} /> Quick Action</Button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Left Column: Profile Summary */}
          <div className="lg:col-span-1 space-y-6">
            <Card className="p-6 text-center">
              <div className="w-24 h-24 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center font-bold text-3xl mx-auto mb-4">
                {student.name.split(' ').map(n => n[0]).join('')}
              </div>
              <h3 className="font-bold text-slate-900">{student.name}</h3>
              <p className="text-xs text-slate-500 font-mono mb-3">{student.enrollmentNo}</p>
              <div className="flex justify-center">
                <span className={cn(
                  "px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider",
                  student.status === 'active' ? "bg-emerald-50 text-emerald-600" : "bg-slate-100 text-slate-500"
                )}>
                  {student.status}
                </span>
              </div>
              
              <div className="mt-6 pt-6 border-t border-slate-100 text-left space-y-4">
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Course</p>
                  <p className="text-sm font-medium text-slate-700">{state.courses.find(c => c.id === student.courseId)?.name}</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Batch</p>
                  <p className="text-sm font-medium text-slate-700">{state.batches.find(b => b.id === student.batchId)?.name}</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Phone</p>
                  <p className="text-sm font-medium text-slate-700">{student.phone}</p>
                </div>
              </div>
            </Card>

            <Card className="p-4 space-y-3">
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Quick Stats</h4>
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500">Attendance</span>
                <span className="text-xs font-bold text-emerald-600">92%</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500">Last Exam</span>
                <span className="text-xs font-bold text-blue-600">88%</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500">Fee Status</span>
                <span className="text-xs font-bold text-amber-600">Pending</span>
              </div>
            </Card>
          </div>

          {/* Right Column: Tabs & Content */}
          <div className="lg:col-span-3 space-y-6">
            {/* Tab Navigation */}
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl w-fit">
              {[
                { id: 'overview', label: 'Overview', icon: LayoutDashboard },
                { id: 'ledger', label: 'Fee Ledger', icon: CreditCard },
                { id: 'attendance', label: 'Attendance', icon: CheckCircle2 },
                { id: 'exams', label: 'Exams', icon: GraduationCap },
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setProfileTab(tab.id as any)}
                  className={cn(
                    "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all",
                    profileTab === tab.id 
                      ? "bg-white text-blue-600 shadow-sm" 
                      : "text-slate-500 hover:text-slate-700 hover:bg-white/50"
                  )}
                >
                  <tab.icon size={16} />
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Tab Content */}
            <div className="animate-in fade-in slide-in-from-top-2 duration-300">
              {profileTab === 'overview' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Card className="p-6">
                    <h3 className="font-bold text-slate-900 mb-4">Personal Information</h3>
                    <div className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <p className="text-[10px] text-slate-400 uppercase font-bold">Father Name</p>
                          <p className="text-sm font-medium">{student.fatherName}</p>
                        </div>
                        <div>
                          <p className="text-[10px] text-slate-400 uppercase font-bold">CNIC / ID</p>
                          <p className="text-sm font-medium">{student.cnic}</p>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <p className="text-[10px] text-slate-400 uppercase font-bold">Date of Birth</p>
                          <p className="text-sm font-medium">{student.dob}</p>
                        </div>
                        <div>
                          <p className="text-[10px] text-slate-400 uppercase font-bold">Gender</p>
                          <p className="text-sm font-medium">{student.gender}</p>
                        </div>
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-400 uppercase font-bold">Email Address</p>
                        <p className="text-sm font-medium">{student.email}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-400 uppercase font-bold">Address</p>
                        <p className="text-sm font-medium">{student.address}, {student.city}</p>
                      </div>
                    </div>
                  </Card>

                  <Card className="p-6">
                    <h3 className="font-bold text-slate-900 mb-4">Academic Details</h3>
                    <div className="space-y-4">
                      <div>
                        <p className="text-[10px] text-slate-400 uppercase font-bold">Enrollment Date</p>
                        <p className="text-sm font-medium">{student.enrollmentDate}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-400 uppercase font-bold">Fee Plan</p>
                        <p className="text-sm font-medium capitalize">{student.feePlan}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-400 uppercase font-bold">Discount Applied</p>
                        <p className="text-sm font-medium">{student.discount}%</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-400 uppercase font-bold">Referred By</p>
                        <p className="text-sm font-medium">{student.referredBy}</p>
                      </div>
                    </div>
                  </Card>
                </div>
              )}

              {profileTab === 'ledger' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <Card className="p-4 bg-emerald-50 border-emerald-100">
                      <p className="text-[10px] font-bold text-emerald-600 uppercase mb-1">Total Paid</p>
                      <h4 className="text-2xl font-black text-emerald-700">₨ {totalPaid.toLocaleString()}</h4>
                    </Card>
                    <Card className="p-4 bg-amber-50 border-amber-100">
                      <p className="text-[10px] font-bold text-amber-600 uppercase mb-1">Total Pending</p>
                      <h4 className="text-2xl font-black text-amber-700">₨ {totalPending.toLocaleString()}</h4>
                    </Card>
                    <Card className="p-4 bg-blue-50 border-blue-100">
                      <p className="text-[10px] font-bold text-blue-600 uppercase mb-1">Next Due Date</p>
                      <h4 className="text-2xl font-black text-blue-700">April 5</h4>
                    </Card>
                  </div>

                  <Card className="p-0 overflow-hidden">
                    <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white">
                      <div className="flex items-center gap-4 flex-1">
                        <h3 className="font-bold text-slate-900 whitespace-nowrap">Transaction History</h3>
                        <div className="relative flex-1 max-w-xs">
                          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
                          <input 
                            type="text" 
                            placeholder="Search month or receipt..." 
                            className="w-full pl-9 pr-4 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                            value={ledgerSearch}
                            onChange={(e) => setLedgerSearch(e.target.value)}
                          />
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button variant="secondary" size="sm" className="gap-2"><Download size={14} /> Export</Button>
                        <Button size="sm" onClick={() => setModals({ ...modals, fee: true })} className="gap-2"><Plus size={14} /> Collect Fee</Button>
                      </div>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-slate-50/50 border-b border-slate-100">
                            <th className="px-6 py-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider">Month</th>
                            <th className="px-6 py-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider">Due Date</th>
                            <th className="px-6 py-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider">Amount</th>
                            <th className="px-6 py-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider">Status</th>
                            <th className="px-6 py-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider">Method</th>
                            <th className="px-6 py-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider">Paid Date</th>
                            <th className="px-6 py-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider text-right">Receipt</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                          {studentFees.map(fee => (
                            <tr key={fee.id} className="hover:bg-slate-50/50 transition-colors group">
                              <td className="px-6 py-4 text-sm font-medium text-slate-700">{fee.month}</td>
                              <td className="px-6 py-4 text-xs text-slate-500">{fee.dueDate}</td>
                              <td className="px-6 py-4 text-sm font-bold text-slate-900">₨ {fee.finalAmount.toLocaleString()}</td>
                              <td className="px-6 py-4">
                                <span className={cn(
                                  "px-2 py-0.5 rounded text-[10px] font-bold uppercase",
                                  fee.status === 'paid' ? "bg-emerald-50 text-emerald-600" : 
                                  fee.status === 'pending' ? "bg-amber-50 text-amber-600" : "bg-red-50 text-red-600"
                                )}>
                                  {fee.status}
                                </span>
                              </td>
                              <td className="px-6 py-4 text-xs text-slate-600">{fee.paymentMethod || '-'}</td>
                              <td className="px-6 py-4 text-xs text-slate-500">{fee.paidDate || '-'}</td>
                              <td className="px-6 py-4 text-xs font-mono text-slate-400 text-right">
                                {fee.receiptNo ? (
                                  <button className="text-blue-600 hover:underline">{fee.receiptNo}</button>
                                ) : '-'}
                              </td>
                            </tr>
                          ))}
                          {studentFees.length === 0 && (
                            <tr>
                              <td colSpan={7} className="py-20 text-center text-slate-400">
                                <CreditCard size={48} className="mx-auto mb-4 opacity-20" />
                                <p className="text-sm italic">No fee transactions found for this student.</p>
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </Card>
                </div>
              )}

              {profileTab === 'attendance' && (
                <Card className="p-12 text-center text-slate-400">
                  <CheckCircle2 size={48} className="mx-auto mb-4 opacity-20" />
                  <h3 className="text-lg font-bold text-slate-900 mb-2">Attendance Records</h3>
                  <p className="text-sm">Detailed session-wise attendance tracking coming soon.</p>
                </Card>
              )}

              {profileTab === 'exams' && (
                <Card className="p-12 text-center text-slate-400">
                  <GraduationCap size={48} className="mx-auto mb-4 opacity-20" />
                  <h3 className="text-lg font-bold text-slate-900 mb-2">Exam Results</h3>
                  <p className="text-sm">Comprehensive academic performance reports coming soon.</p>
                </Card>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderView = () => {
    switch (currentView) {
      case 'dashboard': return renderDashboard();
      case 'students': return renderStudents();
      case 'student-profile': return renderStudentProfile();
      case 'teachers': return renderTeachers();
      case 'batches': return renderBatches();
      case 'sessions': return renderSessions();
      case 'attendance': return renderAttendance();
      case 'fees': return renderFees();
      case 'exams': return renderExams();
      case 'timetable': return renderTimetable();
      case 'audit': return renderAuditLog();
      case 'announcements': return renderAnnouncements();
      case 'reports': return renderReports();
      case 'settings': return renderSettings();
      default: return (
        <div className="flex flex-col items-center justify-center py-20 text-slate-400">
          <AlertCircle size={48} className="mb-4" />
          <h3 className="text-xl font-bold">Module Under Construction</h3>
          <p>This feature will be available in the next update.</p>
          <Button className="mt-6" onClick={() => setCurrentView('dashboard')}>Back to Dashboard</Button>
        </div>
      );
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex text-slate-900 font-sans">
      {/* Sidebar */}
      <aside className={cn(
        "fixed inset-y-0 left-0 z-50 w-64 bg-slate-900 text-white transition-transform duration-300 lg:relative lg:translate-x-0",
        !sidebarOpen && "-translate-x-full lg:hidden"
      )}>
        <div className="p-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center font-black text-lg">B</div>
            <h1 className="text-lg font-black tracking-tight">ACADEMY</h1>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden"><X size={20} /></button>
        </div>

        <nav className="px-4 py-4 space-y-1">
          {navItems.map(item => (
            <button
              key={item.id}
              onClick={() => setCurrentView(item.id)}
              className={cn(
                "w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all",
                currentView === item.id 
                  ? "bg-blue-600 text-white shadow-lg shadow-blue-600/20" 
                  : "text-slate-400 hover:text-white hover:bg-slate-800"
              )}
            >
              <item.icon size={18} />
              {item.label}
            </button>
          ))}
        </nav>

        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-slate-800">
          <div className="flex items-center gap-3 px-4 py-2">
            <div className="w-8 h-8 bg-slate-700 rounded-full flex items-center justify-center font-bold text-xs">A</div>
            <div>
              <p className="text-xs font-bold">{state.currentUser.name}</p>
              <p className="text-[10px] text-slate-500">{state.currentUser.role}</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6 sticky top-0 z-40">
          <div className="flex items-center gap-4">
            <button onClick={() => setSidebarOpen(true)} className="lg:hidden text-slate-500"><Menu size={24} /></button>
            <h2 className="text-sm font-bold text-slate-500 uppercase tracking-widest">
              {navItems.find(i => i.id === currentView)?.label}
            </h2>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden md:flex relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <input type="text" placeholder="Global search..." className="pl-9 pr-4 py-1.5 bg-slate-50 border border-slate-200 rounded-full text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20 w-64" />
            </div>
            
            <button 
              className="relative p-2 text-slate-500 hover:bg-slate-50 rounded-full transition-colors"
              onClick={() => setNotificationsOpen(!notificationsOpen)}
            >
              <Bell size={20} />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border-2 border-white" />
            </button>
          </div>
        </header>

        {/* Content Area */}
        <div className="p-6 overflow-y-auto">
          {renderView()}
        </div>
      </main>

      {/* Notifications Sidebar */}
      {notificationsOpen && (
        <>
          <div className="fixed inset-0 bg-black/20 backdrop-blur-sm z-[60]" onClick={() => setNotificationsOpen(false)} />
          <aside className="fixed inset-y-0 right-0 w-80 bg-white shadow-2xl z-[70] animate-in slide-in-from-right duration-300">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-bold text-slate-900">Notifications</h3>
              <button onClick={() => setNotificationsOpen(false)} className="text-slate-400 hover:text-slate-600"><X size={20} /></button>
            </div>
            <div className="p-4 space-y-4">
              <div className="p-3 bg-blue-50 rounded-lg flex gap-3 border border-blue-100">
                <div className="mt-1 text-blue-600"><AlertCircle size={16} /></div>
                <div>
                  <p className="text-xs font-bold text-slate-900">Fee Overdue</p>
                  <p className="text-[10px] text-slate-600">John Doe has a pending fee for March.</p>
                  <p className="text-[9px] text-blue-400 mt-1">2 hours ago</p>
                </div>
              </div>
              <div className="p-3 bg-amber-50 rounded-lg flex gap-3 border border-amber-100">
                <div className="mt-1 text-amber-600"><Clock size={16} /></div>
                <div>
                  <p className="text-xs font-bold text-slate-900">Upcoming Exam</p>
                  <p className="text-[10px] text-slate-600">Midterm for WD-Batch-A starts in 3 days.</p>
                  <p className="text-[9px] text-amber-400 mt-1">5 hours ago</p>
                </div>
              </div>
            </div>
            <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-slate-100">
              <Button variant="ghost" className="w-full text-xs">Mark all as read</Button>
            </div>
          </aside>
        </>
      )}

      {/* Modals */}
      <Modal isOpen={modals.student} onClose={() => setModals({ ...modals, student: false })} title="Add New Student">
        <form onSubmit={handleAddStudent} className="space-y-4">
          <Input name="name" label="Full Name" required />
          <div className="grid grid-cols-2 gap-4">
            <Input name="fatherName" label="Father Name" required />
            <Input name="cnic" label="CNIC / ID" required />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input name="phone" label="Phone" required />
            <Input name="email" label="Email" type="email" required />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Select name="courseId" label="Course" options={state.courses.map(c => ({ label: c.name, value: c.id }))} />
            <Select name="batchId" label="Batch" options={state.batches.map(b => ({ label: b.name, value: b.id }))} />
          </div>
          <Button type="submit" className="w-full">Register Student</Button>
        </form>
      </Modal>

      <Modal isOpen={modals.fee} onClose={() => setModals({ ...modals, fee: false })} title="Collect Fee">
        <form onSubmit={handleCollectFee} className="space-y-4">
          <Select 
            name="studentId" 
            label="Select Student" 
            value={selectedStudentId || undefined}
            options={state.students.map(s => ({ label: s.name, value: s.id }))} 
          />
          <div className="grid grid-cols-2 gap-4">
            <Input name="amount" label="Amount (₨)" type="number" required />
            <Input name="month" label="For Month" placeholder="e.g. March 2023" required />
          </div>
          <Select name="paymentMethod" label="Payment Method" options={[
            { label: 'Cash', value: 'Cash' },
            { label: 'Bank Transfer', value: 'Bank Transfer' },
            { label: 'Check', value: 'Check' },
            { label: 'Online', value: 'Online' }
          ]} />
          <Button type="submit" className="w-full">Collect Payment</Button>
        </form>
      </Modal>

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
}
