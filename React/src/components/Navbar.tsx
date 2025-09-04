import React from 'react';
import AppBar from '@mui/material/AppBar';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import LaptopChromebookIcon from '@mui/icons-material/LaptopChromebook';
import Box from '@mui/material/Box';
import { useLanguage } from '../context/LanguageContext';

const Navbar: React.FC = () => {
    const { language, setLanguage, t } = useLanguage();

    return (
        <>
            <AppBar
                position="fixed"
                elevation={3}
                sx={{
                    background: 'rgba(255,255,255,0.95)',
                    color: 'black',
                    boxShadow: '0 8px 32px 0 rgba(31, 38, 135, 0.10)',
                    borderRadius: 0,
                    width: '100vw',
                    left: 0,
                    top: 0,
                    zIndex: 1200,
                }}
            >
                <Toolbar
                    sx={{
                        justifyContent: 'space-between',
                        minHeight: 72,
                        px: { xs: 1, sm: 6, md: 12 },
                        flexDirection: { xs: 'column', sm: 'row' },
                        alignItems: { xs: 'stretch', sm: 'center' },
                        gap: { xs: 1, sm: 0 },
                    }}
                >
                    <Box
                        display="flex"
                        alignItems="center"
                        gap={2}
                        sx={{
                            justifyContent: { xs: 'center', sm: 'flex-start' },
                            width: { xs: '100%', sm: 'auto' },
                        }}
                    >
                        <LaptopChromebookIcon
                            sx={{
                                fontSize: 36,
                                color: 'primary.main',
                                filter: 'drop-shadow(0 2px 8px rgba(25,118,210,0.10))'
                            }}
                        />
                        <Typography
                            variant="h5"
                            fontWeight={700}
                            color="primary.main"
                            sx={{
                                letterSpacing: 2,
                                fontFamily: 'Montserrat, Roboto, Arial, sans-serif',
                                textShadow: '0 2px 8px rgba(25,118,210,0.07)',
                                fontSize: { xs: 20, sm: 28 },
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                            }}
                        >
                            {t('title')}
                        </Typography>
                    </Box>
                    <Box
                        display="flex"
                        alignItems="center"
                        justifyContent={{ xs: 'center', sm: 'flex-end' }}
                        width={{ xs: '100%', sm: 'auto' }}
                        mt={{ xs: 1, sm: 0 }}
                    >
                        <Select
                            value={language}
                            onChange={e => setLanguage(e.target.value as 'it' | 'en')}
                            size="small"

                        >
                            <MenuItem value="it">{t('langItalian')}</MenuItem>
                            <MenuItem value="en">{t('langEnglish')}</MenuItem>
                        </Select>
                    </Box>
                </Toolbar>
            </AppBar>

            {/* Spacer per evitare che il contenuto finisca sotto la navbar */}
            <Toolbar sx={{ minHeight: 72 }} />
        </>
    );
};

export default Navbar;
