const Playlist = require('../models/playlist-model')
/*
    This is our back-end API. It provides all the data services
    our database needs. Note that this file contains the controller
    functions for each endpoint.
    
    @author McKilla Gorilla
*/
createPlaylist = (req, res) => {
    const body = req.body;
    console.log("createPlaylist body: " + body);

    if (!body) {
        return res.status(400).json({
            success: false,
            error: 'You must provide a Playlist',
        })
    }

    const playlist = new Playlist(body);
    console.log("playlist: " + JSON.stringify(body));
    if (!playlist) {
        return res.status(400).json({ success: false, error: err })
    }

    playlist
        .save()
        .then(() => {
            return res.status(201).json({
                success: true,
                playlist: playlist,
                message: 'Playlist Created!',
            })
        })
        .catch(error => {
            return res.status(400).json({
                error,
                message: 'Playlist Not Created!',
            })
        })
}
updatePlaylistById = async (req, res) => {
    const body = req.body;
    console.log("updatePlaylist called");
    console.log(body);
    
    if (!body) {
        return res.status(400).json({
            success: false,
            error: 'You must provide a Playlist',
        })
    }
    
    await Playlist.findOne({ _id: req.params.id }, (err, list) => {
        if (err) {
            return res.status(400).json({ success: false, error: err })
        }

        if (body.name != null)
        {
            list.name = body.name;
        }
        if (body.songs != null)
        {
            list.songs = body.songs; // we could individually update the songs, but oh well
        }

        list
            .save()
            .then(() => {
                return res.status(200).json({
                    success: true,
                    playlist: list,
                    message: 'Playlist Updated!',
                })
            })
            .catch(error => {
                return res.status(400).json({
                    error,
                    message: 'Playlist Not Updated!',
                })
            })
    }).catch(err => console.log(err))
}
readPlaylistById = async (req, res) => {
    await Playlist.findOne({ _id: req.params.id }, (err, list) => {
        if (err) {
            return res.status(400).json({ success: false, error: err })
        }

        return res.status(200).json({ success: true, playlist: list })
    }).catch(err => console.log(err))
}
deletePlaylistById = async (req, res) => {
    await Playlist.findByIdAndDelete(req.params.id, (err) => {
        if (err) {
            return res.status(400).json({ success: false, error: err })
        }

        return res.status(200).json({ success: true});
    }).catch(err => console.log(err))
}
readAllPlaylists = async (req, res) => {
    await Playlist.find({}, (err, playlists) => {
        if (err) {
            return res.status(400).json({ success: false, error: err })
        }
        if (!playlists.length) {
            return res
                .status(404)
                .json({ success: false, error: `Playlists not found` })
        }
        return res.status(200).json({ success: true, data: playlists })
    }).catch(err => console.log(err))
}
readAllPlaylistsStartingWith = async (req, res) => {
    let query = req.params.startsWith;
    console.log("Query: %s", query)
    await Playlist.find({ name: { $regex: '^' + query} }, (err, playlists) => {
        if (err) {
            return res.status(400).json({ success: false, error: err })
        }
        if (!playlists.length) {
            return res
                .status(404)
                .json({ success: false, error: `Playlists not found` })
        }
        return res.status(200).json({ success: true, data: playlists })
    }).catch(err => console.log(err))
}
readPlaylistPairs = async (req, res) => {
    await Playlist.find({}, (err, playlists) => {
        if (err) {
            return res.status(400).json({ success: false, error: err })
        }
        if (!playlists.length) {
            return res
                .status(404)
                .json({ success: false, error: 'Playlists not found' })
        }
        else {
            // PUT ALL THE LISTS INTO ID, NAME PAIRS
            let pairs = [];
            for (let key in playlists) {
                let list = playlists[key];
                let pair = {
                    _id: list._id,
                    name: list.name
                };
                pairs.push(pair);
            }
            return res.status(200).json({ success: true, idNamePairs: pairs })
        }
    }).catch(err => console.log(err))
}
readSongs = async (req, res) => {
    const pipeline = [];

    // unwind each element in the array into its own object
    pipeline.push({
        $unwind: {path: '$songs'}
    });

    // filter song objects by query parameter
    let matchObject = {};
    if (req.query.title)
        matchObject['songs.title'] = {'$eq': req.query.title};
    if (req.query.artist)
        matchObject['songs.artist'] = {'$eq': req.query.artist};
    if (req.query.year)
        matchObject['songs.year'] = {'$eq': Number(req.query.year)};
    if (req.query.youTubeId)
        matchObject['songs.youTubeId'] = {'$eq': req.query.youTubeId};
    pipeline.push({
        $match: matchObject
    });

    // group song objects into a single array using only the song fields
    pipeline.push({
        $group: 
            {
                _id: '$songs._id',
                title: { $first: "$songs.title" },
                artist: { $first: "$songs.artist" },
                year: { $first: "$songs.year" },
                youTubeId: { $first: "$songs.youTubeId"}
            }
    });

    const aggr = await Playlist.aggregate(pipeline, (err) => {
        if (err) {
            return res.status(400).json({ success: false, error: err })
        }
    }).catch(err => console.log(err));
    console.log(aggr);

    res.status(200).json({ success: true, songs: aggr })
}

module.exports = {
    createPlaylist,
    readAllPlaylists,
    readAllPlaylistsStartingWith,
    readPlaylistPairs,
    readPlaylistById,
    updatePlaylistById,
    deletePlaylistById,
    readSongs
}