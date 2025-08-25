export type AuthStackParamList = {
  Login: undefined;
  SignUp: undefined;
};

export type MainStackParamList = {
  DailyLogin: { fromMessage?: boolean } | undefined;
  Input: undefined;
  Summary: undefined;
  MessageHistory: undefined;
  History: undefined;
  Activities: undefined;
  ActivityDetail: { activityId: string };
  VoiceLibrary: undefined;
  Settings: undefined;
  Leaderboard: undefined;
  AddFriends: undefined;
};

export type RootStackParamList = AuthStackParamList & MainStackParamList;

export type NavigationProps = {
  navigation: any;
  route: any;
};
