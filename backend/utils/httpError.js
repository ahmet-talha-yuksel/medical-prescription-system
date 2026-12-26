export function httpError(status, message){
    const error = new Error(message);
    error.status= status;
    return error;
}

export function sendError(res, error){
    if(error.status){
        return res.status(error.status).json({message: error.message});
    }

    console.error(error);
    return res.status(500).json({message: 'Internal Server Error'});
}