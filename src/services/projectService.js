import { supabase } from '../lib/supabase';

export const projectService = {
  async getProjectOverview() {
    if (!supabase) return null;
    const { data, error } = await supabase
      .from('projects')
      .select('*')
      .limit(1)
      .single();

    if (error) {
      console.error('Error fetching project overview:', error);
      return null;
    }
    return data;
  },

  async getTasks() {
    if (!supabase) return [];
    const { data, error } = await supabase
      .from('project_tasks')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching project tasks:', error);
      throw error;
    }
    return data ?? [];
  },

  async updateTaskStatus(taskId, newStatus) {
    if (!supabase || !taskId) throw new Error('Invalid task ID');
    const { data, error } = await supabase
      .from('project_tasks')
      .update({ status: newStatus })
      .eq('id', taskId)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async createTask(taskData) {
    if (!supabase) throw new Error('Supabase client unavailable');
    const { data, error } = await supabase
      .from('project_tasks')
      .insert([taskData])
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async getMilestones() {
    if (!supabase) return [];
    const { data, error } = await supabase
      .from('project_milestones')
      .select('*')
      .order('due_date', { ascending: true });

    if (error) throw error;
    return data ?? [];
  },

  async getRisks() {
    if (!supabase) return [];
    const { data, error } = await supabase
      .from('project_risks')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data ?? [];
  },

  async createRisk(riskData) {
    if (!supabase) throw new Error('Supabase client unavailable');
    const riskCode = riskData.risk_code || `RSK-${Math.floor(100 + Math.random() * 900)}`;
    const { data, error } = await supabase
      .from('project_risks')
      .insert([{ ...riskData, risk_code: riskCode }])
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async getActivities() {
    if (!supabase) return [];
    const { data, error } = await supabase
      .from('project_activities')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(20);

    if (error) throw error;
    return data ?? [];
  },

  async getTeamMembers() {
    if (!supabase) return [];
    const { data, error } = await supabase
      .from('project_team_members')
      .select('*')
      .order('member_name', { ascending: true });

    if (error) throw error;
    return data ?? [];
  },

  async getDocuments() {
    if (!supabase) return [];
    const { data, error } = await supabase
      .from('project_documents')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data ?? [];
  }
};
