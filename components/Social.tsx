
import React from 'react';
import { Heart, MessageCircle, Dumbbell, Salad } from 'lucide-react';
import { Post } from '../types';

const Social: React.FC = () => {
  const posts: Post[] = [
    {
      id: '1',
      userId: 'u1',
      userName: 'Sarah J.',
      userAvatar: 'https://picsum.photos/50/50?random=1',
      type: 'workout',
      content: 'Just crushed leg day! New PR on squats 🍑💪',
      timestamp: new Date(),
      likes: 24
    },
    {
      id: '2',
      userId: 'u2',
      userName: 'Lena M.',
      userAvatar: 'https://picsum.photos/50/50?random=2',
      type: 'nutrition',
      content: 'Healthy bowl for lunch. Staying on track! 🥗',
      timestamp: new Date(),
      likes: 12
    }
  ];

  return (
    <div className="pb-20">
      <h2 className="text-2xl font-bold mb-6 text-boss-dark dark:text-white">Community</h2>
      
      <div className="space-y-6">
        {posts.map(post => (
          <div key={post.id} className="bg-white dark:bg-boss-darkcard p-5 rounded-2xl shadow-sm border border-boss-secondary/30 dark:border-zinc-800">
            <div className="flex items-center space-x-3 mb-4">
              <img src={post.userAvatar} alt={post.userName} className="w-10 h-10 rounded-full border-2 border-boss-secondary" />
              <div>
                <h4 className="font-bold text-sm text-boss-dark dark:text-white">{post.userName}</h4>
                <p className="text-xs text-boss-muted">2 hours ago</p>
              </div>
              <div className="ml-auto bg-zinc-50 dark:bg-zinc-800 p-2 rounded-full">
                {post.type === 'workout' ? <Dumbbell className="w-4 h-4 text-boss-primary" /> : <Salad className="w-4 h-4 text-green-500" />}
              </div>
            </div>
            
            <p className="text-boss-dark dark:text-zinc-300 mb-4 text-sm">{post.content}</p>
            
            <div className="flex items-center space-x-4 pt-4 border-t border-boss-secondary/20 dark:border-zinc-800">
              <button className="flex items-center space-x-1 text-boss-muted hover:text-boss-primary transition-colors">
                <Heart className="w-5 h-5" />
                <span className="text-xs font-medium">{post.likes}</span>
              </button>
              <button className="flex items-center space-x-1 text-boss-muted hover:text-boss-primary transition-colors">
                <MessageCircle className="w-5 h-5" />
                <span className="text-xs font-medium">Comment</span>
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Social;
