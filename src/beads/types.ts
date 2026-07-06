export type IssueStatus = 'open' | 'in_progress' | 'blocked' | 'deferred' | 'closed';

export interface Dependency {
  issue_id: string;
  depends_on_id: string;
  type: string;
}

export interface Comment {
  id: string;
  issue_id: string;
  author: string;
  text: string;
  created_at: string;
}

export interface Issue {
  id: string;
  title: string;
  description?: string;
  acceptance_criteria?: string;
  notes?: string;
  status: IssueStatus;
  priority: number;
  issue_type: string;
  owner?: string;
  assignee?: string;
  estimated_minutes?: number;
  created_at: string;
  created_by?: string;
  updated_at: string;
  started_at?: string;
  closed_at?: string;
  labels?: string[];
  dependencies?: Dependency[];
  parent?: string;
  comment_count?: number;
  comments?: Comment[];
}

export interface EpicStatus {
  epic: Issue;
  total_children: number;
  closed_children: number;
  eligible_for_close: boolean;
}
