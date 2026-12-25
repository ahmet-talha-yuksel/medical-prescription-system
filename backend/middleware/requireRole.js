export function requireRole(...roles){
    return(req, res, next) => {
        if(!req.user){
            return res.status(401).json({message: 'Please sign in'});
        }
        if(!roles.includes(req.user.role)) {
            return res.status(403).json({message : 'You are not allowed to do this.'});
        }
        next();
    };
} 