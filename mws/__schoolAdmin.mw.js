module.exports = ({ meta, config, managers }) =>{
    return ({req, res, next, results})=>{
        // Check if token middleware has run and provided user info
        const token = results.__token;
        if(!token){
            return managers.responseDispatcher.dispatch(res, {
                ok: false,
                code: 401,
                errors: 'Authentication required'
            });
        }

        // Check if user is school_admin or superadmin
        if(token.role !== 'school_admin' && token.role !== 'superadmin'){
            return managers.responseDispatcher.dispatch(res, {
                ok: false,
                code: 403,
                errors: 'Access denied. School admin privileges required.'
            });
        }

        next(token);
    }
}
