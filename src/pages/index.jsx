import Layout from "./Layout.jsx";

import Dashboard from "./Dashboard";

import VirtualMachines from "./VirtualMachines";

import Projects from "./Projects";

import Containers from "./Containers";

import Editor from "./Editor";

import Logs from "./Logs";

import Settings from "./Settings";

import Home from "./Home";

import Deployment from "./Deployment";

import { BrowserRouter as Router, Route, Routes, useLocation } from 'react-router-dom';
import AppCatalog from './AppCatalog';

const PAGES = {
    
    Dashboard: Dashboard,
    
    VirtualMachines: VirtualMachines,
    
    Projects: Projects,
    
    Containers: Containers,
    
    Editor: Editor,
    
    Logs: Logs,
    
    Settings: Settings,
    
    Home: Home,
    
    Deployment: Deployment,
    
}

function _getCurrentPage(url) {
    if (url.endsWith('/')) {
        url = url.slice(0, -1);
    }
    let urlLastPart = url.split('/').pop();
    if (urlLastPart.includes('?')) {
        urlLastPart = urlLastPart.split('?')[0];
    }

    const pageName = Object.keys(PAGES).find(page => page.toLowerCase() === urlLastPart.toLowerCase());
    return pageName || Object.keys(PAGES)[0];
}

// Create a wrapper component that uses useLocation inside the Router context
function PagesContent() {
    const location = useLocation();
    const currentPage = _getCurrentPage(location.pathname);
    
    return (
        <Layout currentPageName={currentPage}>
            <Routes>
                <Route path="/" element={<Dashboard />} />
                <Route path="/home" element={<Home />} />
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/virtual-machines" element={<VirtualMachines />} />
                <Route path="/projects" element={<Projects />} />
                <Route path="/containers" element={<Containers />} />
                <Route path="/editor" element={<Editor />} />
                <Route path="/logs" element={<Logs />} />
                <Route path="/settings" element={<Settings />} />
                <Route path="/deployment" element={<Deployment />} />
                <Route path="/catalog" element={<AppCatalog />} />
                
                {/* Handle case-sensitive routes with redirects */}
                <Route path="/Dashboard" element={<Dashboard />} />
                <Route path="/VirtualMachines" element={<VirtualMachines />} />
                <Route path="/Projects" element={<Projects />} />
                <Route path="/Containers" element={<Containers />} />
                <Route path="/Editor" element={<Editor />} />
                <Route path="/Logs" element={<Logs />} />
                <Route path="/Settings" element={<Settings />} />
                <Route path="/Home" element={<Home />} />
                <Route path="/Deployment" element={<Deployment />} />
            </Routes>
        </Layout>
    );
}

export default function Pages() {
    return (
        <Router>
            <PagesContent />
        </Router>
    );
}