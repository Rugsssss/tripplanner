export interface TripAnnouncement {
  id: number;
  tripId: number;
  createdById: number | null;
  title: string;
  content: string;
  createdAt: string;
}

export interface TripAnnouncementRequest {
  title: string;
  content: string;
}

export interface TripAnnouncementComment {
  id: number;
  announcementId: number;
  parentCommentId: number | null;
  authorId: number;
  authorName: string;
  authorAvatar: string | null;
  content: string;
  createdAt: string;
}

export interface CreateTripAnnouncementCommentRequest {
  content: string;
  parentCommentId?: number;
}