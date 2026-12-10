// Field definitions for the four registration forms opened from the LINE OA rich menu.
// Edit sections/fields here to change a form; RegisterForm renders them.
// A field name with a dot ("institution.address") is sent nested in the profile object.
// firstName, lastName and phoneNumber are sent at the top level of the request.

export type ProfileType = 'CAREGIVER' | 'PROVIDER_FACILITY' | 'INDIVIDUAL' | 'CLIENT_FACILITY';

export type Field = {
  name: string;
  label: string;
  type?: 'text' | 'tel' | 'number' | 'textarea' | 'select' | 'radio';
  required?: boolean;
  options?: string[];
  placeholder?: string;
  min?: number;
  max?: number;
  maxLength?: number;
  step?: string;
  // Only shown when another field has this value.
  showIf?: { field: string; equals: string };
};

export type Section = { title: string; description?: string; fields: Field[]; facilityShared?: boolean };

export type FormSpec = {
  type: ProfileType;
  side: 'PROVIDER' | 'CUSTOMER';
  group: string;
  title: string;
  sections: Section[];
};

const genders = ['ชาย', 'หญิง', 'ไม่ระบุ'];

const personal: Section = {
  title: 'ข้อมูลผู้ติดต่อ',
  fields: [
    { name: 'firstName', label: 'ชื่อ', required: true, maxLength: 100 },
    { name: 'lastName', label: 'นามสกุล', required: true, maxLength: 100 },
    { name: 'phoneNumber', label: 'เบอร์โทรศัพท์', type: 'tel', required: true, maxLength: 30, placeholder: '08x-xxx-xxxx' },
  ],
};

const institution: Section = {
  title: 'ข้อมูลสถานบริบาล/ศูนย์ดูแล',
  facilityShared: true,
  fields: [
    { name: 'institution.institutionName', label: 'ชื่อสถานบริบาล/ศูนย์ดูแล', required: true, maxLength: 200 },
    { name: 'institution.institutionType', label: 'ประเภท', type: 'select', options: ['สถานบริบาลผู้สูงอายุ', 'ศูนย์ดูแลผู้ป่วยติดเตียง', 'ศูนย์ฟื้นฟู', 'อื่น ๆ'] },
    { name: 'institution.licenseNumber', label: 'เลขที่ใบอนุญาต', maxLength: 100 },
    { name: 'institution.tel', label: 'เบอร์โทรของสถานบริบาล', type: 'tel', maxLength: 30 },
    { name: 'institution.address', label: 'ที่อยู่', type: 'textarea', maxLength: 500 },
  ],
};

export const forms: Record<string, FormSpec> = {
  'provider/caregiver': {
    type: 'CAREGIVER',
    side: 'PROVIDER',
    group: 'ผู้ให้บริการ',
    title: 'ผู้ดูแลอิสระ',
    sections: [
      personal,
      {
        title: 'ข้อมูลพื้นฐาน',
        fields: [
          { name: 'alias', label: 'ชื่อเล่น', maxLength: 100 },
          { name: 'gender', label: 'เพศ', type: 'radio', options: genders },
          { name: 'height', label: 'ส่วนสูง (ซม.)', type: 'number', min: 0, max: 300, step: '0.1' },
          { name: 'weight', label: 'น้ำหนัก (กก.)', type: 'number', min: 0, max: 500, step: '0.1' },
          { name: 'address', label: 'ที่อยู่', type: 'textarea', maxLength: 500 },
        ],
      },
      {
        title: 'ประสบการณ์',
        fields: [{ name: 'experienceYears', label: 'ประสบการณ์การดูแล (ปี)', type: 'number', min: 0, max: 80 }],
      },
    ],
  },
  'provider/facility': {
    type: 'PROVIDER_FACILITY',
    side: 'PROVIDER',
    group: 'ผู้ให้บริการ',
    title: 'สถานบริบาลหรือศูนย์ดูแล',
    sections: [
      personal,
      institution,
      {
        title: 'บริการที่ให้',
        fields: [
          { name: 'servicesOffered', label: 'บริการที่ให้', type: 'textarea', maxLength: 1000, placeholder: 'เช่น ดูแลผู้สูงอายุ, กายภาพบำบัด' },
          { name: 'capacity', label: 'จำนวนที่รับดูแลได้ (คน)', type: 'number', min: 0, max: 100000 },
        ],
      },
    ],
  },
  'customer/individual': {
    type: 'INDIVIDUAL',
    side: 'CUSTOMER',
    group: 'ผู้รับบริการ',
    title: 'บุคคล/ครอบครัว',
    sections: [
      personal,
      { title: 'ข้อมูลผู้ติดต่อเพิ่มเติม', fields: [{ name: 'alias', label: 'ชื่อเล่น', maxLength: 100 }] },
      {
        title: 'ข้อมูลผู้ที่ต้องการให้ดูแล',
        description: 'กรอกภายหลังได้',
        fields: [
          { name: 'patient.alias', label: 'ชื่อเล่น', maxLength: 100 },
          { name: 'patient.gender', label: 'เพศ', type: 'radio', options: genders },
          { name: 'patient.weight', label: 'น้ำหนัก (กก.)', type: 'number', min: 0, max: 500, step: '0.1' },
          { name: 'patient.height', label: 'ส่วนสูง (ซม.)', type: 'number', min: 0, max: 300, step: '0.1' },
          { name: 'patient.careLocation', label: 'สถานที่ดูแล', type: 'select', options: ['ที่บ้าน', 'โรงพยาบาล', 'อื่น ๆ'] },
        ],
      },
    ],
  },
  'customer/facility': {
    type: 'CLIENT_FACILITY',
    side: 'CUSTOMER',
    group: 'ผู้รับบริการ',
    title: 'สถานบริบาลหรือศูนย์ดูแล',
    sections: [
      personal,
      institution,
      {
        title: 'ผู้ดูแลที่ต้องการ',
        fields: [
          { name: 'skillsNeeded', label: 'ทักษะที่ต้องการ', type: 'textarea', maxLength: 1000 },
          { name: 'certificationNeeded', label: 'ใบรับรองที่ต้องการ', type: 'textarea', maxLength: 1000 },
          { name: 'workTypeNeeded', label: 'ลักษณะงาน', type: 'select', options: ['ประจำ (Full-time)', 'รายวัน/รายชั่วโมง', 'ทั้งสองแบบ'] },
        ],
      },
    ],
  },
};

export const typeLabels: Record<ProfileType, string> = {
  CAREGIVER: 'ผู้ให้บริการ · ผู้ดูแลอิสระ',
  PROVIDER_FACILITY: 'ผู้ให้บริการ · สถานบริบาล/ศูนย์ดูแล',
  INDIVIDUAL: 'ผู้รับบริการ · บุคคล/ครอบครัว',
  CLIENT_FACILITY: 'ผู้รับบริการ · สถานบริบาล/ศูนย์ดูแล',
};
