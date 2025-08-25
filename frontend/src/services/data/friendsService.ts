const baseUrl = 'http://localhost:8000';

export interface ApiUser {
  uid: string;
  name: string;
  stroke: number;
  xp_level: number;
  email: string;
}

export interface User {
  uid: string;
  email: string;
  display_name: string;
}

export interface AllUsersResponse {
  users: User[];
  count: number;
}

export interface LeaderboardResponse {
  users: ApiUser[];
  count: number;
}

export interface Friend {
  id: string;
  name: string;
  level: number;
  streak: number;
  ranking: number;
  isCurrentUser: boolean;
}

class FriendsService {
  /**
   * Get all friends from the API, sorted by level
   */
  async getFriends(currentUserUid: string): Promise<Friend[]> {
    try {
      console.log(`Fetching friends for user: ${currentUserUid}`);
      const response = await fetch(`${baseUrl}/leaderboard/${currentUserUid}`, {
        headers: {
          'Content-Type': 'application/json',
        }
      });

      console.log('Response status:', response.status);
      console.log('Response headers:', response.headers);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('API Error Response:', errorText);
        throw new Error(`Failed to fetch friends from server: ${response.status} ${response.statusText}`);
      }

      const rawText = await response.text();
      console.log('Raw API Response:', rawText);

      let data: LeaderboardResponse;
      try {
        data = JSON.parse(rawText);
        console.log('Parsed API Response:', JSON.stringify(data, null, 2));
      } catch (parseError) {
        console.error('Failed to parse JSON response:', parseError);
        console.error('Raw response that failed to parse:', rawText);
        throw new Error('Invalid JSON response from server');
      }

      // Validate response structure
      if (!data || typeof data !== 'object') {
        console.error('Invalid response structure - not an object:', data);
        throw new Error('Invalid response structure from server');
      }

      if (!Array.isArray(data.users)) {
        console.error('Invalid response structure - users is not an array:', data.users);
        console.error('Type of data.users:', typeof data.users);
        console.error('Full response:', JSON.stringify(data, null, 2));
        throw new Error('Invalid response structure: users field is not an array');
      }

      console.log(`Found ${data.users.length} users in response`);
      
      // Sort users by level (highest first)
      const sortedUsers = [...data.users].sort((a, b) => b.xp_level - a.xp_level);
      console.log('Sorted users:', sortedUsers.map(u => `${u.name} (Level ${u.xp_level})`));
      
      // Convert API users to Friend objects with ranking
      const friends: Friend[] = sortedUsers.map((user, index) => ({
        id: user.uid,
        name: user.uid === currentUserUid ? 'You' : user.name,
        level: user.xp_level,
        streak: user.stroke,
        ranking: index + 1, // 1-based ranking
        isCurrentUser: user.uid === currentUserUid,
      }));

      console.log('Final friends array:', friends);
      return friends;
    } catch (error) {
      console.error('Error fetching friends:', error);
      throw error;
    }
  }

  /**
   * Get a specific friend by ID
   */
  async getFriendById(id: string, currentUserUid: string): Promise<Friend | null> {
    try {
      const friends = await this.getFriends(currentUserUid);
      return friends.find(f => f.id === id) || null;
    } catch (error) {
      console.error('Error fetching friend by ID:', error);
      return null;
    }
  }

  /**
   * Get medal emoji for ranking position
   */
  getMedalEmoji(ranking: number): string {
    switch (ranking) {
      case 1:
        return '🥇';
      case 2:
        return '🥈';
      case 3:
        return '🥉';
      default:
        return '';
    }
  }

  /**
   * Check if ranking position gets a medal
   */
  hasMedal(ranking: number): boolean {
    return ranking >= 1 && ranking <= 3;
  }

  /**
   * Get all users from the API
   */
  async getAllUsers(): Promise<User[]> {
    try {
      console.log('Fetching all users');
      const response = await fetch(`${baseUrl}/get_all_users`, {
        headers: {
          'Content-Type': 'application/json',
        }
      });

      console.log('Get all users response status:', response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('API Error Response:', errorText);
        throw new Error(`Failed to fetch users from server: ${response.status} ${response.statusText}`);
      }

      const rawText = await response.text();
      console.log('Raw get all users response:', rawText);

      let data: AllUsersResponse;
      try {
        data = JSON.parse(rawText);
        console.log('Parsed get all users response:', JSON.stringify(data, null, 2));
      } catch (parseError) {
        console.error('Failed to parse JSON response:', parseError);
        console.error('Raw response that failed to parse:', rawText);
        throw new Error('Invalid JSON response from server');
      }

      // Validate response structure
      if (!data || typeof data !== 'object') {
        console.error('Invalid response structure - not an object:', data);
        throw new Error('Invalid response structure from server');
      }

      if (!Array.isArray(data.users)) {
        console.error('Invalid response structure - users is not an array:', data.users);
        throw new Error('Invalid response structure: users field is not an array');
      }

      console.log(`Found ${data.users.length} total users in response`);
      return data.users;
    } catch (error) {
      console.error('Error fetching all users:', error);
      throw error;
    }
  }

  /**
   * Add a friend by calling the follow API
   */
  async addFriend(followerUid: string, friendUid: string): Promise<boolean> {
    try {
      console.log(`Adding friend: follower=${followerUid}, friend=${friendUid}`);
      const response = await fetch(`${baseUrl}/followed/${followerUid}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          followed_uid: friendUid
        }),
      });

      console.log('Add friend response status:', response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Add friend API Error Response:', errorText);
        return false;
      }

      const responseText = await response.text();
      console.log('Add friend response:', responseText);
      return true;
    } catch (error) {
      console.error('Error adding friend:', error);
      return false;
    }
  }

  /**
   * Delete a friend by calling the delete follow API
   */
  async deleteFriend(followerUid: string, friendUid: string): Promise<boolean> {
    try {
      console.log(`Deleting friend: follower=${followerUid}, friend=${friendUid}`);
      const response = await fetch(`${baseUrl}/followed/${followerUid}/${friendUid}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      console.log('Delete friend response status:', response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Delete friend API Error Response:', errorText);
        return false;
      }

      const responseText = await response.text();
      console.log('Delete friend response:', responseText);
      return true;
    } catch (error) {
      console.error('Error deleting friend:', error);
      return false;
    }
  }

  /**
   * Check if a user is already friends with another user
   */
  async isFriend(currentUserUid: string, targetUserUid: string): Promise<boolean> {
    try {
      console.log(`Checking if ${currentUserUid} is friends with ${targetUserUid}`);
      const friends = await this.getFriends(currentUserUid);
      const isFriend = friends.some(friend => friend.id === targetUserUid && !friend.isCurrentUser);
      console.log(`Friendship status: ${isFriend}`);
      return isFriend;
    } catch (error) {
      console.error('Error checking friendship status:', error);
      return false;
    }
  }

  /**
   * Get existing friend UIDs for a user
   */
  async getExistingFriendUids(currentUserUid: string): Promise<string[]> {
    try {
      console.log(`Getting existing friend UIDs for ${currentUserUid}`);
      const friends = await this.getFriends(currentUserUid);
      const friendUids = friends
        .filter(friend => !friend.isCurrentUser)
        .map(friend => friend.id);
      console.log(`Found ${friendUids.length} existing friends:`, friendUids);
      return friendUids;
    } catch (error) {
      console.error('Error getting existing friend UIDs:', error);
      return [];
    }
  }
}

export const friendsService = new FriendsService();
