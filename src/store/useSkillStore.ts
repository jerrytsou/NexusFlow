import { create } from 'zustand';
import { Skill } from '../types';
import { storage, SKILL_STORAGE_KEY } from '../utils/storage';

// 官方技能包
const OFFICIAL_SKILLS: Skill[] = [
  {
    id: 'email-daily-digest',
    name: '邮件日报助手',
    description: '自动整理今日重要邮件，保存附件，生成摘要报告',
    version: '0.1.0',
    author: '官方',
    tags: ['邮件', '自动化', '摘要', '办公'],
    trigger: { type: 'manual', keyword: ['整理邮件', '邮件日报'] },
    inputSchema: {
      type: 'object',
      properties: {
        savePath: { type: 'string', description: '附件保存路径', required: false, default: './workspace/email_attachments' },
        senderPriority: { type: 'array', description: '优先发件人列表', required: false, default: ['老板', '客户', '财务', '法务'] },
      }
    },
    outputSchema: {
      type: 'object',
      properties: {
        digest: { type: 'string', description: '邮件摘要报告' },
        importantEmailCount: { type: 'number', description: '重要邮件数量' },
        savedAttachmentCount: { type: 'number', description: '保存的附件数量' },
      }
    },
    steps: [
      '读取今天收到的所有邮件，提取发件人、标题、时间、正文、附件信息',
      '根据优先发件人列表和关键词规则，筛选出重要邮件',
      '下载重要邮件的附件，保存到指定路径，按规则命名',
      '汇总所有重要邮件，生成Markdown格式的摘要报告',
      '返回摘要报告、重要邮件数量、附件数量'
    ],
    bindTools: ['email-reader', 'file-manager', 'markdown-generator'],
    bindKnowledgeBaseIds: [],
    installConfig: { requiredEnv: [], requiredSkills: [] },
    createTime: '2026-03-01',
    updateTime: '2026-03-01',
    isInstalled: false,
    isOfficial: true,
  },
  {
    id: 'web-crawler-simple',
    name: '简易网页爬虫',
    description: '抓取指定网页内容，提取标题、正文、图片链接',
    version: '0.1.0',
    author: '官方',
    tags: ['爬虫', '网页', '数据采集'],
    trigger: { type: 'manual', keyword: ['抓取网页', '爬取内容'] },
    inputSchema: {
      type: 'object',
      properties: {
        url: { type: 'string', description: '目标网页URL', required: true },
        extractImages: { type: 'boolean', description: '是否提取图片', required: false, default: true },
      }
    },
    outputSchema: {
      type: 'object',
      properties: {
        title: { type: 'string', description: '网页标题' },
        content: { type: 'string', description: '网页正文' },
        imageUrls: { type: 'array', description: '图片链接列表' },
      }
    },
    steps: [
      '访问目标网页，获取HTML内容',
      '解析HTML，提取网页标题',
      '提取网页正文内容，去除广告和无关信息',
      '如果extractImages为true，提取所有图片链接',
      '返回标题、正文、图片链接'
    ],
    bindTools: ['http-client', 'html-parser'],
    bindKnowledgeBaseIds: [],
    installConfig: { requiredEnv: [], requiredSkills: [] },
    createTime: '2026-03-01',
    updateTime: '2026-03-01',
    isInstalled: false,
    isOfficial: true,
  },
];

interface SkillStore {
  skills: Skill[];
  installedSkills: Skill[];
  
  loadSkills: () => void;
  installSkill: (skillId: string, config?: Record<string, string>) => void;
  uninstallSkill: (skillId: string) => void;
  updateSkill: (skillId: string, updates: Partial<Skill>) => void;
  createCustomSkill: (skill: Omit<Skill, 'id' | 'createTime' | 'updateTime' | 'isOfficial' | 'isInstalled'>) => Skill;
  
  getSkillById: (skillId: string) => Skill | undefined;
  searchSkills: (keyword: string) => Skill[];
  getInstalledSkillById: (skillId: string) => Skill | undefined;
}

export const useSkillStore = create<SkillStore>((set, get) => ({
  skills: OFFICIAL_SKILLS,
  installedSkills: [],

  loadSkills: () => {
    const saved = storage.get<Skill[]>(SKILL_STORAGE_KEY);
    if (saved) {
      set({ 
        skills: [...OFFICIAL_SKILLS, ...saved.filter(s => !s.isOfficial)],
        installedSkills: saved.filter(s => s.isInstalled)
      });
    }
  },

  installSkill: (skillId, config) => {
    const skill = get().skills.find(s => s.id === skillId);
    if (!skill) return;

    const updatedSkill = { ...skill, isInstalled: true, installConfig: { ...skill.installConfig, ...config } };
    set(state => ({
      skills: state.skills.map(s => s.id === skillId ? updatedSkill : s),
      installedSkills: [...state.installedSkills.filter(s => s.id !== skillId), updatedSkill]
    }));
    storage.set(SKILL_STORAGE_KEY, get().skills);
  },

  uninstallSkill: (skillId) => {
    set(state => ({
      skills: state.skills.map(s => s.id === skillId ? { ...s, isInstalled: false } : s),
      installedSkills: state.installedSkills.filter(s => s.id !== skillId)
    }));
    storage.set(SKILL_STORAGE_KEY, get().skills);
  },

  updateSkill: (skillId, updates) => {
    set(state => ({
      skills: state.skills.map(s => s.id === skillId ? { ...s, ...updates, updateTime: new Date().toISOString() } : s),
      installedSkills: state.installedSkills.map(s => s.id === skillId ? { ...s, ...updates, updateTime: new Date().toISOString() } : s)
    }));
    storage.set(SKILL_STORAGE_KEY, get().skills);
  },

  createCustomSkill: (skill) => {
    const newSkill: Skill = {
      ...skill,
      id: `skill_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      createTime: new Date().toISOString(),
      updateTime: new Date().toISOString(),
      isOfficial: false,
      isInstalled: true,
    };
    set(state => ({
      skills: [...state.skills, newSkill],
      installedSkills: [...state.installedSkills, newSkill]
    }));
    storage.set(SKILL_STORAGE_KEY, get().skills);
    return newSkill;
  },

  getSkillById: (skillId) => get().skills.find(s => s.id === skillId),
  searchSkills: (keyword) => get().skills.filter(s => 
    s.name.includes(keyword) || s.description.includes(keyword) || s.tags.some(t => t.includes(keyword))
  ),
  getInstalledSkillById: (skillId) => get().installedSkills.find(s => s.id === skillId),
}));