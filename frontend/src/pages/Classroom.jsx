import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Video, Users, PauseCircle, StopCircle } from 'lucide-react';

const Classroom = () => {
    const { state } = useLocation();
    const navigate = useNavigate();

    // Default values if navigated directly (dev safeguard)
    const { year, dept, section, subject } = state || { year: '0', dept: 'Test', section: 'A', subject: 'Test' };

    return (
        <div className="h-screen bg-black flex flex-col relative overflow-hidden">
            {/* Header Overlay */}
            <div className="absolute top-0 left-0 w-full p-6 z-20 flex justify-between items-start bg-gradient-to-b from-black/80 to-transparent">
                <div className="flex items-center space-x-4">
                    <button onClick={() => navigate(-1)} className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white backdrop-blur-md transition-all">
                        <ArrowLeft className="w-6 h-6" />
                    </button>
                    <div>
                        <h1 className="text-2xl font-bold text-white flex items-center gap-3">
                            {subject} <span className="text-sm font-normal px-2 py-1 bg-neo-blue rounded text-white">{year}-{dept}-{section}</span>
                        </h1>
                        <p className="text-white/70 text-sm flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></span>
                            Live • 00:04:23 Rec
                        </p>
                    </div>
                </div>

                <div className="flex space-x-3">
                    <div className="bg-black/40 backdrop-blur-md px-4 py-2 rounded-xl border border-white/10 flex items-center space-x-3 text-white">
                        <Users className="w-5 h-5 text-neo-cyan" />
                        <span className="font-bold">42</span>
                        <span className="text-xs text-white/50">Present</span>
                    </div>
                </div>
            </div>

            {/* Main Video Feed Area */}
            <div className="flex-1 relative flex items-center justify-center bg-gray-900">
                {/* Placeholder for Video Feed */}
                <div className="text-center opacity-30">
                    <Video className="w-24 h-24 mx-auto mb-4 text-white" />
                    <p className="text-white text-xl">Camera Feed Simulation</p>
                    <img src="http://localhost:5000/video_feed" alt="Video Feed" className="absolute inset-0 w-full h-full object-cover opacity-50" onError={(e) => e.target.style.display = 'none'} />
                </div>

                {/* Recognition Overlay (Simulated) */}
                <div className="absolute bottom-10 left-10 p-4 bg-black/60 backdrop-blur-md rounded-xl border border-white/10 max-w-sm">
                    <h3 className="text-white font-bold mb-2 text-sm uppercase tracking-wider">Latest Recognition</h3>
                    <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 rounded-full bg-green-500 flex items-center justify-center text-white font-bold">R</div>
                        <div>
                            <p className="text-white font-bold text-sm">Rahul Kumar</p>
                            <p className="text-green-400 text-xs">Marked Present • 10:45 AM</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Controls */}
            <div className="p-6 bg-black z-20 flex justify-center space-x-6">
                <button className="flex flex-col items-center space-y-1 group">
                    <div className="w-14 h-14 rounded-full bg-gray-800 flex items-center justify-center group-hover:bg-gray-700 transition-colors">
                        <PauseCircle className="w-6 h-6 text-white" />
                    </div>
                    <span className="text-xs text-white/50 font-medium">Pause</span>
                </button>

                <button
                    onClick={() => navigate('/faculty')}
                    className="flex flex-col items-center space-y-1 group"
                >
                    <div className="w-16 h-16 rounded-full bg-red-600 flex items-center justify-center group-hover:bg-red-700 shadow-lg shadow-red-600/30 transition-all transform group-hover:scale-105">
                        <StopCircle className="w-8 h-8 text-white fill-current" />
                    </div>
                    <span className="text-xs text-red-500 font-bold uppercase tracking-widest mt-1">End Class</span>
                </button>
            </div>
        </div>
    );
};

export default Classroom;
