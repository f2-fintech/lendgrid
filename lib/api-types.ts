// API RESPONSE TYPES
export interface ApiResponse<T = any> {
  success: boolean
  data: T
  page?: number
  count?: number
  error?: string
}

export interface PaginatedResponse<T> {
  success: boolean
  message?: string
  results: T[]
  count: number
  page: number
  pages: number
  activeCount?: number
  inactiveCount?: number
}

export interface CreateResponse<T> {
  success: boolean
  message: string
  data?: T
}

// ENUMS
export enum KYCStatus {
  PENDING = 'PENDING',
  UNDER_REVIEW = 'UNDER_REVIEW',
  RESUBMIT = 'RESUBMIT',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
}

export enum AggregatorType {
  SOURCER = 'SOURCER',
  CHANNEL_PARTNER = 'CHANNEL_PARTNER',
}

export enum BusinessType {
  PROPRIETORSHIP = 'proprietorship',
  PARTNERSHIP = 'partnership',
  PRIVATE_LIMITED = 'private_limited',
  PUBLIC_LIMITED = 'public_limited',
  LLP = 'llp',
}

export enum LenderType {
  BANK = 'bank',
  NBFC = 'nbfc',
  FINTECH = 'fintech',
}

export enum ProductType {
  PERSONAL_LOAN = 'personal_loan',
  BUSINESS_LOAN = 'business_loan',
  HOME_LOAN = 'home_loan',
  EDUCATION_LOAN = 'education_loan',
  AUTO_LOAN = 'auto_loan',
  MACHINERY_LOAN = 'machinery_loan',
  DOCTOR_LOAN = 'doctor_loan',
  CA_LOAN = 'ca_loan',
  LAP = 'lap',
  JUST_ENQUIRY = 'just_enquiry'
}

export enum Status {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
  PENDING = 'PENDING',
}

export enum ApplicationStatus {
  UNDER_CREDIT_REVIEW = 'under credit review',
  OPERATIONS = 'operations',
  PENDENCY_IN_FILE = 'pendency in file',
  FILE_SEND_TO_BANKER = 'file send to banker',
  TO_BE_APPROVED = 'to be approved',
  TO_BE_DISBURSED = 'to be disbursed',
  APPROVED = 'approved',
  DISBURSED = 'disbursed',
  CARRY_FORWARD = 'carry forward',
  REJECTED = 'rejected',
  DROP = 'drop',
  HOLD = 'hold',
  SUBMITTED = 'submitted'
}

export enum CommissionType {
  PERCENTAGE = 'PERCENTAGE',
  FLAT = 'FLAT',
}

export enum RuleStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
  ARCHIVED = 'ARCHIVED',
}

export enum CommissionStatus {
  CALCULATED = 'CALCULATED',
  APPROVED = 'APPROVED',
  PAID = 'PAID',
  DISPUTED = 'DISPUTED',
  REJECTED = 'REJECTED',
  CANCELLED = 'CANCELLED',
  PENDING = 'PENDING',
}

export enum ApplicableFor {
  ALL_AGGREGATORS = 'ALL_AGGREGATORS',
  GOLD_AGGREGATORS = 'GOLD_AGGREGATORS',
  PLATINUM_AGGREGATORS = 'PLATINUM_AGGREGATORS',
  MAGNUS_AGGREGATORS = 'MAGNUS_AGGREGATORS',
}

// USER & AUTH TYPES
export type AppRole = 'super_admin' | 'aggregator_admin' | 'lender_admin' | 'lendgrid_sales'

export interface User {
  _id: string
  username: string
  email: string
  role: string
  contact?: string
  photoUrl?: string
  status?: string
  loginHistory?: string[]
  createdAt?: string
  updatedAt?: string
}

// DOCUMENT TYPES
export type AggregatorDocuments = {
  aadhaarFront?: string;
  aadhaarBack?: string;
  panCard?: string
  gstCertificate?: string
  incorporationCertificate?: string
  bankStatement?: string
  cancelledCheque?: string
  addressProof?: string
}

export type LenderDocuments = {
  panCard?: string
  gstCertificate?: string
  incorporationCertificate?: string
  rbiLicense?: string
  boardResolution?: string
  authorizedSignatory?: string
}

// PROFILE TYPES
export type AggregatorProfile = {
  _id: string
  userId: string
  companyName: string
  companyId?: number
  aggregatorType?: AggregatorType
  rank?: ApplicableFor
  commissionRuleId?: string
  businessType?: BusinessType
  hasRegisteredBusiness?: boolean
  isOmsEnabled?: boolean
  yearOfEstablishment?: string
  registeredAddress?: string
  city?: string
  state?: string
  pincode?: string
  websiteUrl?: string
  gstNumber?: string
  panNumber?: string
  aadhaarNumber?: string
  tanNumber?: string
  cinNumber?: string
  documents?: AggregatorDocuments
  kycStatus?: KYCStatus
  kycRejectionReason?: string
  kycApprovedAt?: string
  kycApprovedBy?: string
  bankName?: string
  accountNumber?: string
  ifscCode?: string
  accountHolderName?: string
  teamMembers?: string[]
  totalApplicationsSubmitted?: number
  totalApplicationsApproved?: number
  totalApplicationsDisbursed?: number
  totalDisbursedAmount?: number
  totalCommissionEarned?: number
  totalPaidOut?: number
  pendingPayout?: number
  conversionRate?: number
  // Referral System
  referralCode?: string
  // Commission config
  fixedCommissionPercent?: number
  lenderCommissions?: LenderCommission[]
  deletedAt?: string
  createdAt: string
  updatedAt: string
  // Populated fields
  user?: User
  kycApprovedByUser?: User
  teamMemberUsers?: User[]
  // Sourcing & Referral fields
  sourcingType?: 'DIRECT' | 'OMS' | 'AGGREGATOR'
  omsReferredBy?: string
  omsReferral?: {
    _id?: string
    employeeName?: string
    employeeEmail?: string
    employeeCode?: string
    referralCode?: string
    designation?: string
  }
  referredByAggregatorId?: string
  referredByReferralCode?: string
  referredByAggregator?: {
    _id: string
    companyName: string
    referralCode?: string
    user?: {
      username?: string
      email?: string
    }
  }
}

export type LenderCommission = {
  lenderName: string
  commissionPercent: number
}

export type LenderProfile = {
  _id: string
  userId: string
  lenderName: string
  lenderType?: LenderType
  registeredAddress?: string
  city?: string
  state?: string
  pincode?: string
  gstNumber?: string
  panNumber: string
  tanNumber?: string
  cinNumber?: string
  rbiLicenseNumber?: string
  websiteUrl?: string
  pocName?: string
  documents?: LenderDocuments
  kycStatus?: KYCStatus
  kycRejectionReason?: string
  kycApprovedAt?: string
  kycApprovedBy?: string
  branches?: string[]
  totalApplicationsReceived?: number
  totalDisbursedAmount?: number
  totalCommissionPaid?: number
  pendingCommissionPayouts?: number
  deletedAt?: string
  createdAt: string
  updatedAt: string
  // Populated fields
  user?: User
  kycApprovedByUser?: User
}

export type LenderBranch = {
  _id: string
  lenderId: string
  branchName: string
  branchCode?: string
  address?: string
  city?: string
  state?: string
  pincode?: string
  contactPerson?: string
  contactEmail?: string
  contactPhone?: string
  managerId?: string
  status?: Status
  deletedAt?: string
  createdAt: string
  updatedAt: string
  // Populated fields
  lender?: LenderProfile
  manager?: User
}

// APPLICATION TYPES
export interface WorkHistoryEntry {
  action: string;
  comment: string;
  timestamp: string;
  updatedBy?: string | null;
}

export interface Application {
  _id: string

  // IDs
  aggregatorId: string
  lenderId: string
  productId: string

  // Populated references
  aggregator?: User
  lender?: User
  product?: Product

  // Customer Details
  customerName: string
  customerEmail: string
  customerPhone: string
  customerPan?: string | null
  customerAddress?: string | null
  customerCity?: string | null
  customerState?: string | null
  customerPincode?: string | null

  // Loan Details
  loanAmount: number
  tenure?: number | null
  status: string

  // Files
  documents: string[]

  // Disbursal Information
  approvedAmount?: number | null
  approvedDate?: string | null
  disbursedAmount?: number | null
  disbursedDate?: string | null

  // Admin audit actions
  platformCommission?: number
  rejectedBy?: string | null
  rejectionReason?: string | null
  workHistory?: WorkHistoryEntry[];
  createdBy?: string | null;
  updatedBy?: string | null;
  createdAt: string
  updatedAt: string
}

// PRODUCT TYPES
export type Product = {
  _id: string
  name: string
  lenderName?: string
  description?: string
  productType: string
  minAmount: number
  maxAmount: number
  tenure?: number
  interestRate: string
  commissionPercent: number
  processingFeePercent?: number
  ageRange?: string
  minIncome?: number
  minCreditScore?: string
  requiredDocuments?: string[]
  isActive: boolean
  lender?: User
  createdAt?: string
  updatedAt?: string
}

export type ProductSummary = {
  _id: string
  lenderId?: string
  name: string
  description?: string
  productType: string
  minAmount: number
  maxAmount: number
  tenure?: number
  interestRate: string
  commissionPercent: number
  processingFeePercent?: number
  ageRange?: string
  minIncome?: number
  minCreditScore?: string
  requiredDocuments?: string[]
  isActive?: boolean
  createdAt?: string
  updatedAt?: string
  lender?: {
    profile: {
      _id: string;
      lenderName?: string;
      lenderType?: string;
      gstNumber?: string;
      address?: string;
    };
    user: {
      _id: string;
      username?: string;
      email?: string;
      status?: string;
    };
  };
}

export type CreateProductDto = {
  lenderId?: string
  lenderName?: string
  name: string
  description?: string
  productType: string
  minAmount: number
  maxAmount: number
  tenure?: number
  interestRate: string
  commissionPercent: number
  processingFeePercent?: number
  ageRange?: string,
  minIncome?: number,
  minCreditScore?: string,
  requiredDocuments?: string[]
  isActive?: boolean
}

// COMMISSION & PAYOUT TYPES
export interface Payout {
  id: string
  amount: number
  status: 'Pending' | 'Approved' | 'Rejected'
  requestDate: string
  approvalDate?: string
  utrNumber?: string
  comments?: string
  aggregatorId: string
  lenderId: string
}

export interface DealLender {
  id: string
  name: string
  type: 'bank' | 'nbfc' | 'fintech'
  status: 'active' | 'inactive'
  createdAt?: string
  updatedAt?: string
}

export interface RuleLenderCommission {
  lenderName: string
  securedRate?: number
  unsecuredRate?: number
}

export interface CommissionRule {
  id: string;
  ruleName: string;
  productType: string;
  commissionType: CommissionType;
  commissionRate: number;
  minAmount: number;
  maxAmount: number;
  applicableFor: ApplicableFor;
  aggregatorType: AggregatorType;
  status: RuleStatus;
  priority: number;
  description?: string;
  lenderCommissions?: RuleLenderCommission[];
  createdAt: string;
  updatedAt: string;
  createdBy?: {
    id: string;
    username: string;
    email: string;
  };
  updatedBy?: {
    id: string;
    username: string;
    email: string;
  };
}

export interface CommissionTransaction {
  id: string;
  ticketId: number;
  aggregatorId: string;
  companyId: number;
  disbursedAmount: number;
  disbursedDate: string;
  cashbackAmount: number;
  grossCommission: number;
  commissionAfterCashback: number;
  commissionType: CommissionType;
  commissionRate: number;
  commissionRateSource?: string;
  tdsRate: number;
  tdsAmount: number;
  finalCommission: number;
  caseType?: string;
  loanType?: string;
  loanCategory?: string;
  aggregatorType?: string;
  status: CommissionStatus;
  aggregatorRank?: string;
  aggregatorName?: string;
  provider?: string;
  calculatedAt: string;
  approvedAt?: string;
  paidAt?: string;
  utrNumber?: string;
  paymentProofUrl?: string;
  adminNotes?: string;
  remarks?: string;
  createdAt: string;
  updatedAt: string;
  approvedBy?: string;
  paidBy?: string;
}

export interface CreateCommissionRuleInput {
  ruleName: string;
  productType: string;
  commissionType: CommissionType;
  commissionRate: number;
  minAmount: number;
  maxAmount: number;
  applicableFor: ApplicableFor;
  aggregatorType: AggregatorType;
  priority?: number;
  description?: string;
  effectiveFrom?: Date;
  effectiveTo?: Date;
  lenderCommissions?: RuleLenderCommission[];
}

export interface UpdateCommissionRuleInput {
  ruleName?: string;
  commissionRate?: number;
  minAmount?: number;
  maxAmount?: number;
  status?: RuleStatus;
  description?: string;
  priority?: number;
  lenderCommissions?: RuleLenderCommission[];
}

export interface CalculateCommissionInput {
  ticketId: number;
  disbursedAmount: number;
}

export interface UpdateCommissionStatusInput {
  status: CommissionStatus
  remarks?: string
  utrNumber?: string
  paymentProofUrl?: string
  adminNotes?: string
}

export interface CommissionRuleFilterInput {
  productType?: string;
  status?: RuleStatus;
  applicableFor?: ApplicableFor;
  aggregatorType?: AggregatorType;
}

export interface CommissionTransactionFilterInput {
  aggregatorId?: string;
  status?: CommissionStatus;
  loanType?: string;
  searchTerm?: string;
  month?: number;
  year?: number;
}

export interface PaginatedCommissionRules {
  success: boolean;
  message: string;
  data: CommissionRule[];
  total: number;
  page: number;
  limit: number;
  pages: number;
}

export interface PaginatedCommissionTransactions {
  success: boolean;
  message: string;
  data: CommissionTransaction[];
  total: number;
  calculatedCount?: number;
  completedCount?: number;
  totalAmount?: number;
  page: number;
  limit: number;
  pages: number;
}

export interface CommissionStatusBreakdown {
  calculated: number;
  approved: number;
  paid: number;
  disputed: number;
  rejected: number;
  cancelled: number;
}

export interface GroupedCommissionTransactions {
  companyId: number;
  aggregatorId: string;
  aggregatorName?: string;
  totalDisbursedAmount: number;
  totalFinalCommission: number;
  transactionCount: number;
  latestCalculatedAt?: string;
  statusBreakdown: CommissionStatusBreakdown;
  transactions: CommissionTransaction[];
}

export interface PaginatedGroupedCommissionTransactions {
  success: boolean;
  message: string;
  data: GroupedCommissionTransactions[];
  total: number;
  totalTransactions: number;
  calculatedCount?: number;
  completedCount?: number;
  totalAmount?: number;
  page: number;
  limit: number;
  pages: number;
}

export interface CommissionGroupSummary {
  companyId: number;
  aggregatorId: string;
  aggregatorName?: string;
  totalDisbursedAmount: number;
  totalFinalCommission: number;
  transactionCount: number;
  latestCalculatedAt?: string;
  statusBreakdown: CommissionStatusBreakdown;
}

export interface PaginatedCommissionGroupSummaries {
  success: boolean;
  message: string;
  data: CommissionGroupSummary[];
  total: number;
  totalTransactions: number;
  calculatedCount?: number;
  completedCount?: number;
  totalAmount?: number;
  page: number;
  limit: number;
  pages: number;
}

export interface PaginatedAggregatorCommissionTransactions {
  success: boolean;
  message: string;
  data: CommissionTransaction[];
  total: number;
  page: number;
  limit: number;
  pages: number;
}

export type BirthdayBucket = 'TODAY' | 'UPCOMING' | 'MISSED' | 'THIS_MONTH';

export interface CustomerBirthdayItem {
  customerId: number;
  name: string;
  email?: string;
  contact?: string;
  normalizedPhone?: string;
  dob: string;
  wishYear: number;
  ageTurning: number;
  daysUntilBirthday: number;
  bucket: BirthdayBucket;
  isThisMonth: boolean;
  companyId?: number;
  applicationCount: number;
  isWished: boolean;
  wishedAt?: string;
  lastWishedMessage?: string;
}

export interface CustomerBirthdaySummary {
  todayCount: number;
  upcomingCount: number;
  missedCount: number;
  wishedCount: number;
  totalCount: number;
}

export interface CustomerBirthdaysResponse {
  success: boolean;
  message: string;
  summary: CustomerBirthdaySummary;
  data: CustomerBirthdayItem[];
}

export interface MarkBirthdayWishedInput {
  customerId: number;
  wishYear: number;
  customerName: string;
  customerContact?: string;
  companyId?: number;
  message: string;
}

export interface MarkBirthdayWishedResponse {
  success: boolean;
  message: string;
  customerId: number;
  wishYear: number;
  wishedAt: string;
}

export interface CommissionRuleResponse {
  success: boolean;
  message: string;
  data?: CommissionRule;
}

export interface CommissionTransactionResponse {
  success: boolean;
  message: string;
  data?: CommissionTransaction;
}
