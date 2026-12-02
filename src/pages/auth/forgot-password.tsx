import { Link, useLocation } from 'react-router-dom';
import MainLayout from '../../components/widgets/layout';
import { AuthForm } from '../../components/widgets/form';
import { TitleSection } from '../../components/title-section';
import { authWithInvite, getInviteCode } from '../../assets/shared/utils/courseInvite';

export default function ForgotPasswordPage() {
  const { search } = useLocation();

  return (
    <MainLayout className="">
      <AuthForm>
        <TitleSection
          title="Відновлення пароля"
          subtitle="Для відновлення доступу зверніться до адміністратора вашого закладу."
        />
        <Link to={authWithInvite('/sign-in', getInviteCode(search))}>Повернутися до входу</Link>
      </AuthForm>
    </MainLayout>
  );
}
