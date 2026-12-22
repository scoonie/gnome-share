import User from "./user.type";

export type Share = {
  id: string;
  name?: string;
  files: any;
  creator?: User;
  description?: string;
  expiration: Date;
  size: number;
  hasPassword: boolean;
};

export type CreateShare = {
  id: string;
  name?: string;
  description?: string;
  expiration: string;
  security: ShareSecurity;
};

export type ShareMetaData = {
  id: string;
  isZipReady: boolean;
  zipCreationFailed: boolean;
};

export type MyShare = Omit<Share, "hasPassword"> & {
  views: number;
  createdAt: Date;
  security: MyShareSecurity;
};

export type ShareFile = {
  id: string;
  name: string;
  size: number;
};

export type MyReverseShare = {
  id: string;
  name: string;
  description?: string;
  maxShareSize: number;
  shareExpiration: Date;
  remainingUses: number;
  token: string;
  viewerEmails: string[];
  isOwner: boolean;
  shares: (Omit<MyShare, "size"> & { files: ShareFile[] })[];
};

export type ShareSecurity = {
  maxViews?: number;
  password?: string;
};

export type MyShareSecurity = {
  passwordProtected: boolean;
  maxViews: number;
};
